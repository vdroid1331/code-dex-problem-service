const LANGUAGES = ['html', 'css', 'js'];

const fail = (title, message) => { throw new Error(`"${title}": ${message}`); };

/** A text in parts. A heading inside of a code block is none. */
function split(text, mark) {
    const parts = [];
    let isCode = false;
    for(const line of text.split('\n')) {
        if(line.startsWith('```')) isCode = !isCode;
        if(!isCode && line.startsWith(`${mark} `)) parts.push({ name: line.slice(mark.length + 1).trim(), lines: [] });
        else if(parts.length > 0) parts.at(-1).lines.push(line);
    }
    return parts.map(({ name, lines }) => ({ name, text: lines.join('\n').trim() }));
}

/** The code blocks of a part, by language. */
function readBlocks(title, text) {
    const blocks = [...text.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)];
    if(blocks.length === 0 || blocks.some(([, language]) => !LANGUAGES.includes(language))) fail(title, 'a part has no code, or in another language');
    return Object.fromEntries(blocks.map(([, language, code]) => [language, code]));
}

const readCode = (title, text) => readBlocks(title, text).js ?? fail(title, 'a test has no JavaScript');

/** One file with problems. README.md describes how it looks. `traps` are solutions that look right, and have to fail. */
function parse(text) {
    return split(text, '#').map(({ name: title, text }) => {
        const [intro] = text.split(/^## /m);
        const [head, ...statement] = intro.split('\n');
        const [difficulty, tags, library = 'none'] = head.split(' | ');
        const parts = Object.fromEntries(split(text, '##').map(({ name, text }) => [name, text]));
        for(const name of ['Files', 'Solution', 'Tests', 'Traps', 'Explanation']) if(!parts[name]) fail(title, `"${name}" is missing`);

        const files = readBlocks(title, parts.Files);
        const change = changes => {
            if(Object.keys(changes).some(name => files[name] === undefined)) fail(title, 'a solution changes a file that users don\'t have');
            return { ...files, ...changes };
        };
        return {
            title, difficulty, tags: tags.split(', '),
            description: statement.join('\n').trim(),
            editorial: parts.Explanation,
            question: {
                type: 'page', library, files,
                solution: change(readBlocks(title, parts.Solution)),
                setup: parts.Setup ? readCode(title, parts.Setup) : '',
                tests: split(parts.Tests, '###').map(({ name, text }) => {
                    const [, test, width] = name.match(/^(.*?)(?: \((\d+) px\))?$/);
                    return { name: test, code: readCode(title, text), ...(width && { width: Number(width) }) };
                })
            },
            traps: split(parts.Traps, '###').map(({ name, text }) => ({ name, files: change(readBlocks(title, text)) }))
        };
    });
}

module.exports = { parse };
