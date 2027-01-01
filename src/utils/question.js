const { createHash } = require('crypto');

const { GENERATORS } = require('../generators');
const { useLocalImages } = require('./localImages');

const shorten = text => createHash('sha256').update(text).digest('hex').slice(0, 12);

/** Says nothing about the order in which the options were written, and changes with the text, so that an old answer is noticed. */
const toOptionId = (problemId, { text }) => shorten(`${problemId}:${text}`);

/** Of a page. Results of other tests say nothing about these. */
const toVersion = ({ setup, tests }) => shorten(JSON.stringify([setup, tests]));

/** The question without its key. Each user has the options in another order, so that "B" can't be passed on. */
function toShown({ _id, question, day }, userId = '') {
    if(question.type === 'number') return { type: 'number', unit: question.unit ?? '', ...(day && { day }) };
    if(question.type === 'written') return { type: 'written' };
    if(question.type === 'design') return { type: 'design', estimates: question.estimates.map(({ text, unit = '' }) => ({ text, unit })) };
    if(question.type === 'page') {
        const { library, files, setup, tests } = question;
        return { type: 'page', library, files, setup, tests, version: toVersion(question) };
    }
    const options = question.options.map(option => ({ id: toOptionId(_id, option), text: useLocalImages(option.text) }));
    if(question.isShuffled !== false) {
        const place = ({ id }) => shorten(`${userId}:${id}`);
        options.sort((a, b) => place(a) < place(b) ? -1 : 1);
    }
    return { type: 'options', hasSeveral: Boolean(question.hasSeveral), options, ...(day && { day }) };
}

/** What a user may see after they have answered. */
function toReview({ _id, question, editorial }) {
    return {
        explanation: useLocalImages(editorial ?? ''),
        ...(question.type === 'options' && { rightIds: question.options.filter(({ isRight }) => isRight).map(option => toOptionId(_id, option)) }),
        ...(question.type === 'number' && { number: { answer: question.answer, tolerance: question.tolerance ?? 0, unit: question.unit ?? '' } }),
        ...(question.type === 'design' && { estimates: question.estimates.map(({ answer, tolerance = 0 }) => ({ answer, tolerance })) }),
        ...(question.type === 'page' && { solution: question.solution })
    };
}

/** Numbers such as 0.1 + 0.2 aren't exact. */
const isClose = (a, b, tolerance) => Math.abs(a - b) <= tolerance + 1e-9 * Math.max(1, Math.abs(b));

/** Whether an answer is right. Several options only count together. Written answers have no verdict, only a checklist, and designs also have estimates. */
function check({ _id, kind, question }, answer) {
    const base = { problemId: String(_id), kind, isOutdated: false };
    if(answer.type !== question.type) return { ...base, isOutdated: true };
    if(question.type === 'written') return { ...base, checklist: question.checklist };
    if(question.type === 'design') {
        const { estimates, checklist } = question;
        const given = estimates.map((_, i) => answer.estimates[i] ?? null);
        return { ...base, checklist, estimates: given.map((value, i) => value === null ? null : isClose(value, estimates[i].answer, estimates[i].tolerance ?? 0)) };
    }
    if(question.type === 'number') return { ...base, isRight: isClose(answer.value, question.answer, question.tolerance ?? 0) };

    // The tests ran in the browser of the user, so this is only as honest as they are
    if(question.type === 'page') {
        const isOutdated = answer.version !== toVersion(question) || answer.passed.length !== question.tests.length;
        return { ...base, isOutdated, isRight: !isOutdated && answer.passed.every(Boolean) };
    }

    const ids = new Set(answer.ids);
    const options = question.options.map(option => ({ id: toOptionId(_id, option), isRight: Boolean(option.isRight) }));
    if([...ids].some(id => !options.some(option => option.id === id))) return { ...base, isOutdated: true };
    return { ...base, isRight: options.every(({ id, isRight }) => ids.has(id) === isRight) };
}

/** What has to be done before a question can be published, in words for its author. */
function findMissingInQuestion({ question, editorial }) {
    const missing = [];
    if(question.generator && !GENERATORS.has(question.generator)) missing.push('Turn off the numbers for each user: nothing here makes them');
    if(question.type === 'options') {
        const texts = question.options.map(({ text }) => text.trim());
        const right = question.options.filter(({ isRight }) => isRight).length;
        if(texts.length < 2) missing.push('Add at least two options');
        if(texts.some(text => !text)) missing.push('Write a text for every option');
        if(new Set(texts).size < texts.length) missing.push('Give every option another text');
        if(right === 0) missing.push('Mark the right option');
        if(right > 1 && !question.hasSeveral) missing.push('Mark only one option as right, or let users choose several');
    }
    if(question.type === 'number' && typeof question.answer !== 'number') missing.push('Write the right number');
    if(question.type === 'design') {
        if(question.estimates.some(({ text }) => !text.trim())) missing.push('Write what every estimate asks for');
        if(question.estimates.some(({ answer }) => typeof answer !== 'number')) missing.push('Write the right number of every estimate');
    }
    if(question.type === 'page') {
        const names = Object.keys(question.files).filter(name => question.files[name] !== undefined);
        if(names.length === 0) missing.push('Add a file that users can change');
        if(names.some(name => !question.solution[name]?.trim())) missing.push('Write the solution of every file');
        if(question.tests.length === 0) missing.push('Add a test');
        if(question.tests.some(({ name, code }) => !name.trim() || !code.trim())) missing.push('Write a name and the code of every test');
    }
    const isWritten = ['written', 'design'].includes(question.type);
    if(isWritten) {
        if(question.checklist.length === 0) missing.push('Add a point to the checklist');
        if(question.checklist.some(text => !text.trim())) missing.push('Write a text for every point of the checklist');
    }
    if(!editorial.trim()) missing.push(isWritten ? 'Write a model answer' : 'Write an explanation');
    return missing;
}

module.exports = { check, findMissingInQuestion, toReview, toShown };
