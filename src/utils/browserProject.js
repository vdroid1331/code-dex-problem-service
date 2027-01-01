const fs = require('fs');
const path = require('path');

const readText = file => fs.readFileSync(file, 'utf8');

/** All files below a folder, by their path in it. */
function readFiles(folder) {
    if(!fs.existsSync(folder)) return {};
    const names = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile() && !entry.name.startsWith('.'));
    const paths = names.map(({ parentPath, name }) => path.relative(folder, path.join(parentPath, name)).split(path.sep).join('/')).sort();
    return Object.fromEntries(paths.map(name => [name, readText(path.join(folder, name))]));
}

/** "// test: What has to be so (400 px)", and below each the code. What comes before the first one is an error. */
function parseTests(name, text) {
    const [before, ...tests] = text.split(/^\/\/ test: /m);
    if(before.trim() || tests.length === 0) throw new Error(`${name} has to begin with "// test: "`);
    return tests.map(test => {
        const [first, ...lines] = test.split('\n');
        const [, title, width] = first.trim().match(/^(.*?)(?: \((\d+) px\))?$/);
        return { name: title, code: lines.join('\n').trim(), ...(width && { width: Number(width) }) };
    });
}

/** The parts of a project for the browser that aren't in project.md. */
function readBrowserProject(folder) {
    const { 'setup.js': setup = '', ...tests } = readFiles(path.join(folder, 'tests'));
    const files = readFiles(path.join(folder, 'start'));
    return {
        files, setup,
        /** What is different in the end. Only for checking the tests */
        solution: { ...files, ...readFiles(path.join(folder, 'solution')) },
        /** By milestone */
        tests: Object.fromEntries(Object.entries(tests).map(([name, text]) => [name.replace(/\.js$/, ''), parseTests(name, text)]))
    };
}

module.exports = { parseTests, readBrowserProject };
