// Adds the problems that want a shell script to data/leetcode.json. Every solution runs in the real Bash
// of the evaluator, which has to be built next to this repo: npm run build in code-dex-evaluator-service.
// Usage: node shellBuild.js <folder with the downloads> <file> [slugs]
const fs = require('fs');
const path = require('path');

const { scriptStart } = require('codedex-shared/contracts');

const { toMarkdown } = require('../convert');
const { Random } = require('./random');
const specs = require('./shellSpecs');
const { openSources, solutionFiles } = require('./sources');

const EXECUTOR = path.join(__dirname, '../../../../code-dex-evaluator-service/dist/containers/bashExecutor');

async function run(startSnippet, code, inputs) {
    const Executor = require(EXECUTOR).default;
    const { results, compileErrors } = await new Executor().collectEach({ code: `${startSnippet}\n\n${code}`, limits: {}, checker: { type: 'exact' } }, inputs);
    return results ?? inputs.map(() => ({ error: compileErrors }));
}

const toTests = spec => {
    const samples = spec.samples.map(([input, wanted]) => ({ input, wanted }));
    return [...samples, ...spec.tests(new Random(spec.slug)).map(input => ({ input }))];
};

/** What a file contains becomes a block of code, line by line. */
function toStatement(html) {
    const files = [];
    const text = toMarkdown(html.replace(/<pre>([^]*?)<\/pre>/g, (_, content) => `<p>FILE${files.push(content.trim()) - 1}</p>`));
    return text.replace(/FILE(\d+)/g, (_, i) => `\`\`\`\n${files[i]}\n\`\`\``);
}

async function build(spec, source) {
    const tests = toTests(spec);
    const inputs = tests.map(({ input }) => input);
    const startSnippet = scriptStart(spec.file);
    const userSnippet = `# Read ${spec.file}, and ${spec.task}\n`;
    const outputsOf = async code => (await run(startSnippet, code, inputs)).map(({ output, error }) => output ?? { error });

    const [ours, ...others] = await Promise.all([spec.solution, ...solutionFiles(source, 'sh').map(({ code }) => code)].map(outputsOf));
    if(others.length === 0) throw new Error('there is only our own solution');
    for(const [i, { input, wanted = ours[i] }] of tests.entries()) {
        for(const outputs of [ours, ...others]) if(outputs[i] !== wanted) throw new Error(`${input.slice(0, 200)} gives ${JSON.stringify(outputs[i]).slice(0, 300)}, not ${JSON.stringify(wanted).slice(0, 300)}`);
    }
    for(const code of [userSnippet, ...spec.wrong]) if((await outputsOf(code)).every((output, i) => output === ours[i])) throw new Error(`accepts ${code}`);

    const text = fs.readFileSync(path.join(source.doocs, 'README_EN.md'), 'utf8');
    const html = text.slice(text.indexOf('<!-- description:start -->') + 26, text.indexOf('<!-- description:end -->'));
    const note = `**Input and output on CodeDex:** The input of a test is what \`${spec.file}\` contains. What your script prints is its answer.`;
    return {
        slug: spec.slug, number: source.number, title: source.title, difficulty: text.match(/^difficulty: (\w+)/m)[1].toLowerCase(), tags: ['Shell'],
        description: `${toStatement(html)}\n\n${note}`, codeStubs: [{ language: 'BASH', startSnippet, userSnippet, endSnippet: '' }],
        testCases: inputs.map((input, i) => ({ input, output: ours[i], isSample: i < spec.samples.length }))
    };
}

async function main([folder, outputFile, ...slugs]) {
    const sources = openSources(folder);
    const kept = [];
    const wanted = specs.filter(({ slug }) => slugs.length === 0 || slugs.includes(slug));
    await Promise.all(wanted.map(async spec => {
        try {
            const problem = await build(spec, sources.get(spec.slug));
            kept.push(problem);
            console.log(`${spec.slug}: ${problem.testCases.length} tests`);
        } catch(error) {
            console.log(`- ${spec.slug}: ${error.message}`);
        }
    }));
    const added = new Set(kept.map(({ slug }) => slug));
    const others = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, 'utf8')).filter(({ slug }) => !added.has(slug)) : [];
    fs.writeFileSync(outputFile, JSON.stringify([...others, ...kept].sort((a, b) => a.number - b.number), null, 1));
    console.log(`${kept.length} problems for Bash, ${wanted.length - kept.length} refused`);
    process.exit(); // the connection to Docker would keep it alive
}

if(require.main === module) main(process.argv.slice(2));
module.exports = { toTests };
