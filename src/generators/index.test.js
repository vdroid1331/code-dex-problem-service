const test = require('node:test');
const assert = require('node:assert');

const { questionSchema } = require('codedex-shared/contracts');

const { findMissingInQuestion } = require('../utils/question');
const createRandom = require('./random');
const { ALL, GENERATORS, personalize } = require('.');

const TIMES = 300;

test('every generator makes whole questions, and a second way finds the same answer', () => {
    assert.strictEqual(GENERATORS.size, ALL.length);
    for(const { name, title, make } of ALL) {
        const texts = new Set();
        for(let i = 0; i < TIMES; i++) {
            const { description, question, editorial, proof } = make(createRandom(`${name}:${i}`));
            const about = `${title} #${i}: ${description}\n${JSON.stringify(question)}\n${editorial}`;
            assert.ok(proof(), about);
            assert.deepStrictEqual(findMissingInQuestion({ question: { ...question, generator: name }, editorial }), [], about);
            assert.ok(questionSchema.safeParse(question).success, about);
            assert.doesNotMatch(description + editorial + JSON.stringify(question), /undefined|NaN|Infinity|null|\[object|\d\.\d{5}/, about);
            texts.add(description + JSON.stringify(question));
        }
        assert.ok(texts.size >= 5, `${title} has only ${texts.size} texts`);
    }
});

test('the numbers are other ones for each user and day, and stay the same within it', () => {
    const problem = { title: 'x', description: 'saved', editorial: 'saved', question: { type: 'number', answer: 1, generator: ALL[0].name } };
    const text = (...args) => personalize(problem, ...args).description;
    assert.strictEqual(text('ann', '2027-01-01'), text('ann', '2027-01-01'));
    assert.ok(new Set(['ann', 'bob', 'cat'].flatMap(user => ['2027-01-01', '2027-01-02'].map(day => text(user, day)))).size > 3);
    const fixed = { ...problem, question: { type: 'number', answer: 1 } };
    assert.strictEqual(personalize(fixed, 'ann'), fixed);
    assert.strictEqual(personalize({ ...problem, question: { ...problem.question, generator: 'gone' } }, 'ann').description, 'saved');
});
