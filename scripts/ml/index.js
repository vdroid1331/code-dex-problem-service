// The problems about machine learning, which build.py made from source/*.md. See README.md
const problems = require('./problems.json');

module.exports = problems.map(({ solutions, ...problem }) => ({ problem: { ...problem, companies: [] }, solutions }));
