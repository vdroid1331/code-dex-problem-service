const BadRequest = require('../errors/badrequest.error');

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const MAX_LENGTH = 100;

/** Turns ?search=, ?difficulty= and ?tag= into a MongoDB filter. Empty ones are ignored. */
function parseFilter(query) {
    const search = parseText('search', query.search);
    const difficulty = parseText('difficulty', query.difficulty);
    const tag = parseText('tag', query.tag);
    if(difficulty && !DIFFICULTIES.includes(difficulty)) {
        throw new BadRequest('difficulty', { difficulty: `Has to be one of ${DIFFICULTIES.join(', ')}` });
    }

    const filter = {};
    if(search) filter.title = { $regex: escapeRegex(search), $options: 'i' };
    if(difficulty) filter.difficulty = difficulty;
    if(tag) filter.tags = tag;
    return filter;
}

/** Only accepts text: Express turns ?tag[$ne]=x into an object, which MongoDB would run as an operator. */
function parseText(name, value = '') {
    if(typeof value !== 'string' || value.length > MAX_LENGTH) {
        throw new BadRequest(name, { [name]: `Has to be text of at most ${MAX_LENGTH} characters` });
    }
    return value.trim();
}

const escapeRegex = (text) => text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

module.exports = parseFilter;
