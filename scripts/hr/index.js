// Questions about behavior, as in a talk with HR or a manager. README.md describes the format of source/*.md.
// Add new ones at the end of the last file, or the numbers of the others change.
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const slugify = require('../../src/utils/slugify');

const FIRST_NUMBER = 17401;
const SOURCE = join(__dirname, 'source');
/** They ask for something that has happened, so a story from the story bank fits. */
const ABOUT_THE_PAST = ['Projects', 'Conflict', 'Failure', 'Leadership'];

/** The collections that have a question like this. LICENSES.md says more. */
const SOURCES = {
    tih: '[Tech Interview Handbook](https://www.techinterviewhandbook.org/behavioral-interview-questions/) by Yangshun Tay',
    ask: '[Interviewee-Questions](https://github.com/sanjeevyadavIT/Interviewee-Questions) by Sanjeev Yadav',
    hr30: '[Most common HR interview questions](https://github.com/minianon/Most-common-HR-interview-questions) by Tushar Bhardwaj',
    amazon: '[Behavioural Interview Questions](https://github.com/gicappa/Behavioural-Interview-Questions/blob/main/amazon.md) by Gian Carlo Pace'
};

const PARTS = ['Q', 'Why', 'Good', 'Weak', 'Avoid', 'Checklist'];
const FORMAT = new RegExp(`^# (.+)\\n(easy|medium|hard) \\| ([^|\\n]+?)(?: \\| (.+))?\\n${PARTS.map(part => `${part}:\\s+([\\s\\S]+?)\\n`).join('')}$`);
const toList = text => text.split('\n').map(line => line.replace(/^- /, ''));

function parse(text) {
    const [, title, difficulty, topic, from, question, why, good, weak, avoid, checklist] = text.match(FORMAT) ?? [];
    if(!title) throw new Error(`"${text.slice(0, 50)}" has parts that are missing or in the wrong order`);
    const sources = from?.split(', ').map(name => SOURCES[name]) ?? [];
    if(sources.includes(undefined)) throw new Error(`"${title}" names a source that is not here`);
    const isStory = ABOUT_THE_PAST.includes(topic);
    return {
        title, difficulty,
        tags: ['Behavioral', topic],
        companies: [],
        description: `${question}\n\nWrite it as you would say it${isStory ? ', in about two minutes' : ''}.`,
        question: { type: 'written', checklist: toList(checklist) },
        editorial: [
            `### What it is about\n\n${why}`,
            `### A good answer\n\n${good}`,
            `### A weak answer\n\n${weak}`,
            `### Typical mistakes\n\n${avoid}`,
            '*Everybody in the examples is made up. Your own answer has to be true.*',
            ...(sources.length > 0 ? [`*A question like this is also in ${new Intl.ListFormat('en-GB').format(sources)}. The answers are our own.*`] : [])
        ].join('\n\n')
    };
}

const readQuestions = () => readdirSync(SOURCE).filter(file => file.endsWith('.md')).sort()
    .flatMap(file => readFileSync(join(SOURCE, file), 'utf8').split(/^={5,}\n/m).map(text => parse(`${text.trim()}\n`)));

module.exports = readQuestions().map((question, i) => ({
    problem: { ...question, kind: 'written', slug: slugify(question.title), number: FIRST_NUMBER + i, codeStubs: [], testCases: [] },
    solutions: {}
}));
