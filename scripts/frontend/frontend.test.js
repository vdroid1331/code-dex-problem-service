const assert = require('node:assert');
const { test } = require('node:test');

const { kindOf } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const { parse } = require('./format');
const frontend = require('.');

test('every problem about a page can be saved, and is known as one', async () => {
    assert.ok(frontend.length >= 30);
    const others = ['questions', 'problems', 'tables', 'backend', 'systems', 'hr', 'ml'].flatMap(name => require(`../${name}`)).map(({ problem }) => problem.number);
    for(const { problem } of frontend) {
        await new Problem(problem).validate();
        assert.strictEqual(kindOf(problem.question), 'page', problem.title);
        assert.ok(problem.tags.includes('Frontend'), problem.title);
        assert.ok(!others.includes(problem.number), `${problem.title}: the number ${problem.number} is taken`);
        assert.notDeepStrictEqual(problem.question.solution, problem.question.files, problem.title);
    }
    for(const { title, traps } of frontend.sources) assert.ok(traps.length > 0, title);
});

const block = (language, code) => `\`\`\`${language}\n${code}\n\`\`\`\n`;
const PAGE = `# A Title
easy | Frontend, CSS
What to do.

## Files
${block('html', '<p>')}${block('css', '# is no heading here')}
## Solution
${block('css', 'p {}')}
## Tests
### On a phone (400 px)
${block('js', 'ok(1)')}
## Traps
### Too much
${block('css', 'q {}')}
## Explanation
Why.
`;

test('files that a solution leaves out are those from the start', () => {
    const [{ title, question, traps, description, editorial }] = parse(PAGE);
    assert.deepStrictEqual([title, description, editorial], ['A Title', 'What to do.', 'Why.']);
    assert.deepStrictEqual(question, {
        type: 'page', library: 'none', setup: '',
        files: { html: '<p>\n', css: '# is no heading here\n' },
        solution: { html: '<p>\n', css: 'p {}\n' },
        tests: [{ name: 'On a phone', code: 'ok(1)\n', width: 400 }]
    });
    assert.deepStrictEqual(traps, [{ name: 'Too much', files: { html: '<p>\n', css: 'q {}\n' } }]);
});

test('a problem that lacks something is refused', () => {
    assert.throws(() => parse(PAGE.replace('## Traps', '## Trap')), /"Traps" is missing/);
    assert.throws(() => parse(PAGE.replace('```css\nq {}', '```js\nq()')), /a file that users don't have/);
});
