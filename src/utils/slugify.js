const ROUTES = ['companies', 'ping', 'random', 'tags']; // taken in problems.routes.js

/**
 * "Pow(x, n)" -> "pow-x-n". Undefined if nothing usable is left, such as for a title
 * in Chinese: the problem is then opened by its id.
 */
function slugify(title) {
    const slug = title
        .normalize('NFKD').replace(/[\u0300-\u036f]/g, '') // é -> e
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return slug && !ROUTES.includes(slug) ? slug : undefined;
}

module.exports = slugify;
