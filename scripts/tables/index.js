// The problems about tables for data engineers and analysts that `npm run seed` adds, and their solutions. README.md describes how they are made
const problems = require('./problems.json');

module.exports = problems.map(({ solutions, ...problem }) => ({ problem: { companies: [], ...problem }, solutions }));
