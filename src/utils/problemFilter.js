const { DIFFICULTIES, PROBLEM_KINDS, PROBLEM_PROGRESS } = require('codedex-shared/contracts');
const { BadRequestError } = require('codedex-shared/server');

const { CODE } = require('./problemState');

const MAX_LENGTH = 100;
const MAX_IDS = 100;

/**
 * Turns ?search=, ?difficulty=, ?tag=, ?company=, ?kind= and ?ids= into a MongoDB filter. Empty ones are ignored.
 * `progress` and `bookmarked` depend on the user, so they are only checked here.
 */
function parseFilter(query) {
    const search = parseText('search', query.search);
    const difficulty = parseText('difficulty', query.difficulty);
    const tag = parseText('tag', query.tag);
    const company = parseText('company', query.company);
    if(difficulty && !DIFFICULTIES.includes(difficulty)) {
        throw new BadRequestError('Invalid structure for difficulty provided', { difficulty: `Has to be one of ${DIFFICULTIES.join(', ')}` });
    }

    const kind = parseText('kind', query.kind);
    if(kind && !PROBLEM_KINDS.includes(kind)) {
        throw new BadRequestError('Invalid structure for kind provided', { kind: `Has to be one of ${PROBLEM_KINDS.join(', ')}` });
    }
    const progress = parseText('progress', query.progress);
    if(progress && !PROBLEM_PROGRESS.includes(progress)) {
        throw new BadRequestError('Invalid structure for progress provided', { progress: `Has to be one of ${PROBLEM_PROGRESS.join(', ')}` });
    }

    const filter = {};
    if(progress) filter.progress = progress;
    if(query.bookmarked === 'true') filter.bookmarked = true;
    if(query.ids) filter._id = { $in: parseIds(query.ids) };
    if(search) Object.assign(filter, searchFor(search));
    if(difficulty) filter.difficulty = difficulty;
    if(tag) filter.tags = tag;
    if(company) filter.companies = company;
    if(kind) Object.assign(filter, kind === 'code' ? CODE : { kind });
    return filter;
}

/** "53" is a number or a part of a title, and "53. Maximum" is both. */
function searchFor(text) {
    const title = { $regex: escapeRegex(text), $options: 'i' };
    const [, number, rest] = text.match(/^#?(\d{1,6})(?:\.\s*(.*))?$/) ?? [];
    if(!number) return { title };
    const found = { number: Number(number), ...(rest && { title: { $regex: escapeRegex(rest), $options: 'i' } }) };
    return { $and: [{ $or: [found, { title }] }] }; // others have an $or of their own
}

/** ?sort=number or title, with a minus in front for the other direction. */
function parseSort({ sort = 'number' }) {
    const [, minus, field] = /^(-?)(number|title)$/.exec(sort) ?? [];
    if(!field || typeof sort !== 'string') throw new BadRequestError('Invalid structure for sort provided', { sort: 'Has to be number, -number, title or -title' });
    return { field, direction: minus ? -1 : 1 };
}

/** Ids separated by commas, to look up the titles of problems. */
function parseIds(text) {
    const ids = typeof text === 'string' ? text.split(',') : [];
    if(ids.length === 0 || ids.length > MAX_IDS || !ids.every(id => /^[0-9a-f]{24}$/i.test(id))) {
        throw new BadRequestError('Invalid structure for ids provided', { ids: `Has to be at most ${MAX_IDS} ids, separated by commas` });
    }
    return ids;
}

/** Only accepts text: Express turns ?tag[$ne]=x into an object, which MongoDB would run as an operator. */
function parseText(name, value = '') {
    if(typeof value !== 'string' || value.length > MAX_LENGTH) {
        throw new BadRequestError(`Invalid structure for ${name} provided`, { [name]: `Has to be text of at most ${MAX_LENGTH} characters` });
    }
    return value.trim();
}

const escapeRegex = (text) => text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

module.exports = parseFilter;
module.exports.parseSort = parseSort;
module.exports.parseText = parseText;
module.exports.escapeRegex = escapeRegex;
