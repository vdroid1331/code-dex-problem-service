// Runs JavaScript or TypeScript programs on their tests. Same job and result lines as runner.py.
// Every test gets a new context, which is much faster than a new process.
const { stripTypeScriptTypes } = require('node:module');
const readline = require('node:readline');
const vm = require('node:vm');

const LANGUAGE = process.argv[2];
const TIMEOUT_MS = 4000;

const decode = text => Buffer.from(text, 'base64').toString();
const encode = text => Buffer.from(text).toString('base64');
const quiet = Object.fromEntries(['log', 'error', 'warn', 'info', 'debug'].map(name => [name, () => {}]));

function run(script, input) {
    let output = '';
    const process = { getBuiltinModule: () => ({ readFileSync: () => input }), stdout: { write: text => output += text } };
    try {
        script.runInNewContext({ process, console: quiet }, { timeout: TIMEOUT_MS });
        return `=${output}`;
    } catch(error) {
        return error?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' ? '!timeout' : `!${error}`.slice(0, 300);
    }
}

readline.createInterface({ input: process.stdin }).on('line', line => {
    const [name, code, ...inputs] = line.split('\t');
    let results;
    try {
        const source = LANGUAGE === 'TYPESCRIPT' ? stripTypeScriptTypes(decode(code), { mode: 'transform' }) : decode(code);
        const script = new vm.Script(source);
        results = inputs.map(input => run(script, decode(input)));
    } catch(error) {
        results = inputs.map(() => `!compile ${error}`.slice(0, 300));
    }
    process.stdout.write(`${[name, ...results.map(encode)].join('\t')}\n`);
});
