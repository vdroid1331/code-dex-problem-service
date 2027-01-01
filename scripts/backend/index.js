// The problems about servers that `npm run seed` adds, and their solutions. README.md describes how they are made
const problems = require('./problems.json');

module.exports = problems.map(({ solutions, ...problem }) => ({ problem: { companies: [], ...problem }, solutions }));
