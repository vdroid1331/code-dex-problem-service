// Compiles a program in Kotlin once, and runs it with each input, in the evaluator's image
const { execFile } = require('child_process');

const { promisify } = require('util');

const run = promisify(execFile);
const SCRIPT = `cd /sandbox && IFS= read -r code && echo "$code" | base64 -d > Main.kt
java -XX:SharedArchiveFile=/usr/local/kotlin/compiler.jsa -XX:TieredStopAtLevel=1 -Djava.io.tmpdir=/sandbox -cp "$KOTLIN_COMPILER" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-reflect -nowarn -kotlin-home /usr/local/kotlin -d . Main.kt || exit 1
while IFS= read -r input; do echo "$input" | base64 -d | java -cp .:/usr/local/kotlin/lib/kotlin-stdlib.jar MainKt || exit 1; done`;

/** Returns what it prints for each input. */
async function runKotlin(code, inputs) {
    const { stdout: images } = await run('docker', ['images', '--format', '{{.Repository}}:{{.Tag}}', 'codedex-kotlin']);
    const [image] = images.split('\n');
    if(!image) throw new Error('The evaluator makes the image codedex-kotlin when it starts. Start it once');
    const started = run('docker', ['run', '--rm', '-i', '--network', 'none', '--memory', '1g', '--tmpfs', '/sandbox:exec,mode=1777', '--user', '1000:1000', image, 'bash', '-c', SCRIPT], { maxBuffer: 2 ** 26 });
    started.child.stdin.end([code, ...inputs].map(text => `${Buffer.from(text).toString('base64')}\n`).join(''));
    const { stdout } = await started.catch(error => { throw new Error((error.stderr || error.message).slice(0, 2000)); });
    return stdout.trim().split('\n');
}

module.exports = { runKotlin };
