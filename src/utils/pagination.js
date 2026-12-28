const { BadRequestError } = require('codedex-shared/server');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_PAGE = 1000000;

/** Reads ?page= and ?limit= from a query string. Pages start at 1. */
function parsePagination({ page, limit }) {
    return {
        page: parseNumber('page', page, 1, MAX_PAGE),
        limit: parseNumber('limit', limit, DEFAULT_LIMIT, MAX_LIMIT)
    };
}

function parseNumber(name, text, defaultValue, max) {
    if(text === undefined) return defaultValue;
    const value = /^\d+$/.test(text) ? Number(text) : NaN;
    if(!(value >= 1 && value <= max)) {
        throw new BadRequestError(`Invalid structure for ${name} provided`, { [name]: `Has to be a whole number from 1 to ${max}` });
    }
    return value;
}

module.exports = parsePagination;
