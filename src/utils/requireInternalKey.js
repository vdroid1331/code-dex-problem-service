const { INTERNAL_API_KEY } = require('../config/server.config');
const Unauthorized = require('../errors/unauthorized.error');

/**
 * Lets only our own services through. If no key is configured, nobody gets through.
 */
function requireInternalKey(req, res, next) {
    if(!INTERNAL_API_KEY || req.get('x-internal-key') !== INTERNAL_API_KEY) {
        return next(new Unauthorized());
    }
    next();
}

module.exports = requireInternalKey;
