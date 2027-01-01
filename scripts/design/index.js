// The problems about the design of classes, which build.js made from source/*.md. See README.md
const { toStubs } = require('./format');
const problems = require('./problems.json');

module.exports = problems.map(({ className, init, calls, solutions, ...problem }) => ({
    problem: { ...problem, companies: [], codeStubs: toStubs({ className, init, calls }) },
    solutions
}));
