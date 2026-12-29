const { createAuthenticator, requirePermissions } = require('codedex-shared/server');
const Redis = require('ioredis');

const logger = require('./logger');
const { AUTH_SERVICE_URL, REDIS_HOST, REDIS_PORT } = require('./server.config');

// Only to see whether a token was taken back. Not part of /health: problems can be read without it
const redis = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
redis.on('error', error => logger.error({ err: error }, 'redis'));

const authenticate = createAuthenticator({ keys: `${AUTH_SERVICE_URL}/.well-known/jwks.json`, redis });

/** Middleware that only lets users with all of these permissions through, and sets `req.user`. */
const allow = (...permissions) => requirePermissions(authenticate, ...permissions);

/** Middleware for what guests can see too: sets `req.user` if there is a token, which then has to be valid. */
const allowGuests = (req, res, next) => req.headers.authorization ? allow()(req, res, next) : next();

module.exports = { allow, allowGuests, redis };
