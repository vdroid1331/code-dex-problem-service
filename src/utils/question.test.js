const test = require('node:test');
const assert = require('node:assert');

const problems = require('../../scripts/problems');
const questions = require('../../scripts/questions');
const { check, findMissingInQuestion, toReview, toShown } = require('./question');

const OPTIONS = {
    _id: '1', kind: 'choice', editorial: 'Because', question: { type: 'options', hasSeveral: true, isShuffled: true, options: ['a', 'b', 'c', 'd', 'e'].map(text => ({ text, isRight: text < 'c' })) }
};
const NUMBER = { _id: '2', kind: 'choice', question: { type: 'number', answer: 0.3, tolerance: 0.1, unit: 'm' } };
const WRITTEN = { _id: '3', kind: 'written', question: { type: 'written', checklist: ['one'] } };
const DESIGN = {
    _id: '4', kind: 'written', editorial: 'Because',
    question: { type: 'design', checklist: ['one'], estimates: [{ text: 'How many?', answer: 0.3, tolerance: 0.1, unit: 'GB' }, { text: 'How big?', answer: 7 }] }
};
const PAGE = {
    _id: '5', kind: 'page', editorial: 'Because',
    question: { type: 'page', library: 'none', setup: '', files: { js: '// here' }, solution: { js: 'secret()' }, tests: [{ name: 'One', code: 'ok(1)' }, { name: 'Two', code: 'ok(2)' }] }
};

const idsOf = (problem, ...texts) => toShown(problem, 'ann').options.filter(({ text }) => texts.includes(text)).map(({ id }) => id);
const choose = (...texts) => check(OPTIONS, { type: 'options', ids: idsOf(OPTIONS, ...texts) }).isRight;

test('nothing that users see before their answer gives it away', () => {
    for(const problem of [OPTIONS, NUMBER, WRITTEN, DESIGN]) {
        assert.doesNotMatch(JSON.stringify(toShown(problem, 'ann')), /isRight|answer|tolerance|checklist|0\.3|Because/);
    }
});

test('the options have an order for each user, which stays the same', () => {
    const order = (user, problem = OPTIONS) => toShown(problem, user).options.map(({ text }) => text).join('');
    assert.strictEqual(order('ann'), order('ann'));
    assert.ok(new Set(['ann', 'bob', 'cat', 'dan', 'eve'].map(user => order(user))).size > 1);
    assert.strictEqual(order('ann', { ...OPTIONS, question: { ...OPTIONS.question, isShuffled: false } }), 'abcde');
});

test('only all of the right options are right', () => {
    assert.deepStrictEqual([choose('a', 'b'), choose('a'), choose('a', 'b', 'c'), choose('d')], [true, false, false, false]);
    assert.deepStrictEqual(new Set(toReview(OPTIONS).rightIds), new Set(idsOf(OPTIONS, 'a', 'b')));
});

test('numbers may be off by the tolerance, and by what a computer rounds', () => {
    const enter = (value, question = NUMBER.question) => check({ ...NUMBER, question }, { type: 'number', value }).isRight;
    assert.deepStrictEqual([0.2, 0.4, 0.45, -0.3].map(value => enter(value)), [true, true, false, false]);
    assert.ok(enter(0.1 + 0.2, { type: 'number', answer: 0.3 }));
    assert.ok(!enter(0.30001, { type: 'number', answer: 0.3 }));
});

test('an answer to something else is noticed, and a written one gets a checklist instead of a verdict', () => {
    assert.ok(check(OPTIONS, { type: 'options', ids: ['old'] }).isOutdated);
    assert.ok(check(OPTIONS, { type: 'number', value: 1 }).isOutdated);
    const { isRight, checklist } = check(WRITTEN, { type: 'written', text: 'Hello' });
    assert.deepStrictEqual([isRight, checklist], [undefined, ['one']]);
});

test('a design has estimates that are checked, and a checklist', () => {
    assert.deepStrictEqual(toShown(DESIGN).estimates, [{ text: 'How many?', unit: 'GB' }, { text: 'How big?', unit: '' }]);
    const estimate = (...estimates) => check(DESIGN, { type: 'design', texts: {}, estimates });
    assert.deepStrictEqual([estimate(0.25, 8).estimates, estimate(0, 7).estimates, estimate(null).estimates, estimate().checklist], [[true, false], [false, true], [null, null], ['one']]);
    assert.deepStrictEqual(toReview(DESIGN).estimates, [{ answer: 0.3, tolerance: 0.1 }, { answer: 7, tolerance: 0 }]);
    assert.ok(check(DESIGN, { type: 'written', text: 'a' }).isOutdated);
    assert.deepStrictEqual(findMissingInQuestion(DESIGN), []);
    assert.strictEqual(findMissingInQuestion({ editorial: '', question: { type: 'design', checklist: [], estimates: [{ text: ' ' }] } }).length, 4);
});

test('authors learn what is missing', () => {
    const missing = (question, editorial = 'Why') => findMissingInQuestion({ question, editorial });
    assert.deepStrictEqual(missing(OPTIONS.question), []);
    assert.strictEqual(missing({ type: 'options', options: [{ text: '', isRight: false }] }, '').length, 4);
    assert.deepStrictEqual(missing({ ...OPTIONS.question, hasSeveral: false }), ['Mark only one option as right, or let users choose several']);
    assert.deepStrictEqual(missing({ type: 'options', options: [{ text: 'a', isRight: true }, { text: 'a ' }] }), ['Give every option another text']);
    assert.deepStrictEqual([missing({ type: 'number' }), missing({ type: 'number', answer: 0 })], [['Write the right number'], []]);
    assert.strictEqual(missing({ type: 'written', checklist: [] }, ' ').length, 2);
});

test('the questions that come with CodeDex are complete, and have names and numbers of their own', () => {
    for(const { problem } of questions) assert.deepStrictEqual(findMissingInQuestion(problem), [], problem.title);
    const all = [...problems, ...questions].map(({ problem }) => problem);
    for(const field of ['title', 'slug', 'number']) assert.strictEqual(new Set(all.map(problem => problem[field])).size, all.length, field);
});

test('a page is right once all of its tests passed, and its solution is only for the review', () => {
    const shown = toShown(PAGE);
    assert.doesNotMatch(JSON.stringify(shown), /secret|Because/);
    const answer = (passed, version = shown.version) => check(PAGE, { type: 'page', files: {}, passed, version });
    assert.deepStrictEqual([answer([true, true]).isRight, answer([true, false]).isRight], [true, false]);
    assert.deepStrictEqual([answer([true]), answer([true, true], 'old')].map(({ isOutdated, isRight }) => [isOutdated, isRight]), [[true, false], [true, false]]);
    assert.deepStrictEqual(toReview(PAGE), { explanation: 'Because', solution: { js: 'secret()' } });
    assert.deepStrictEqual(findMissingInQuestion(PAGE), []);
    assert.strictEqual(findMissingInQuestion({ editorial: '', question: { ...PAGE.question, solution: {}, tests: [] } }).length, 3);
});
