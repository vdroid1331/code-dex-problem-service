// Questions about the design of systems. README.md describes the format of source/*.md.
// Add new ones at the end of the last file, or the numbers of the others change.
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const slugify = require('../../src/utils/slugify');

const FIRST_NUMBER = 17301;
const SOURCE = join(__dirname, 'source');
/** How far off an estimate can be. A day has 86,400 seconds, and those who calculate with 100,000 get 14% less. */
const TOLERANCE = 0.25;

/** Whose material we used, which has the license CC BY 4.0. LICENSES.md says more. */
function toCredit(from) {
    const sources = from.split(', ').map(name => name.startsWith('numbers:')
        ? `[System Design Numbers](https://github.com/design-gurus/system-design-numbers/blob/main/estimations/${name.slice(8)}.md) by DesignGurus.io`
        : `[Awesome System Design](https://github.com/linnykoleh/awesome-system-design/blob/master/solutions/${name}.md) by linnykoleh`);
    return `*Adapted from ${sources.join(' and ')}, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We changed the numbers and wrote the text.*`;
}

/** The calculation itself is in the file, so that nobody has to trust a result. */
function calculate(text) {
    if(!/^[\d\s.e*/()+-]+$/.test(text)) throw new Error(`"${text}" is no calculation`);
    return Number(Function(`return ${text}`)().toPrecision(4));
}

/** Pages that retell a course, whose text we can't use. But anybody can read them there. */
const toLinks = more => `*Another solution to read: ${more.split(', ').map(name => `[${name}](https://github.com/linnykoleh/awesome-system-design/blob/master/solutions/${name}.md)`).join(', ')}.*`;

function parse(text) {
    const [, title, difficulty, tags, from, more, read, rest] = text.match(/^# (.+)\n(easy|medium|hard) \| (.+)\n(?:from: (.+)\n)?(?:more: (.+)\n)?(?:read: (.+)\n)?\n([\s\S]+)$/) ?? [];
    const [description, ...parts] = (rest ?? '').split(/^## (?=(?:Estimates|Checklist|Answer)$)/m);
    if(!title || parts.map(part => part.split('\n', 1)[0]).join() !== 'Estimates,Checklist,Answer') throw new Error(`"${text.slice(0, 50)}" has parts that are missing or in the wrong order`);
    const [estimates, checklist, answer] = parts.map(part => part.slice(part.indexOf('\n')).trim());
    return {
        title, difficulty,
        tags: ['System Design', ...tags.split(', ')],
        companies: [],
        description: `${description.trim()}\n\nTake about 45 minutes, and explain your decisions as you would in an interview.`,
        question: {
            type: 'design',
            estimates: estimates.split('\n').map(line => {
                const [text, calculation, unit] = line.split(' | ');
                const answer = calculate(calculation);
                return { text, answer, tolerance: Number((answer * TOLERANCE).toPrecision(3)), unit };
            }),
            checklist: checklist.split('\n').map(line => line.replace(/^- /, ''))
        },
        editorial: [answer, ...(from ? [toCredit(from)] : []), ...(more ? [toLinks(more)] : []), ...(read ? [`*How companies do it: ${read}.*`] : [])].join('\n\n')
    };
}

const readSystems = () => readdirSync(SOURCE).filter(file => file.endsWith('.md')).sort()
    .flatMap(file => readFileSync(join(SOURCE, file), 'utf8').split(/^={5,}\n/m).map(text => parse(`${text.trim()}\n`)));

module.exports = readSystems().map((system, i) => ({
    problem: { ...system, kind: 'written', slug: slugify(system.title), number: FIRST_NUMBER + i, codeStubs: [], testCases: [] },
    solutions: {}
}));
