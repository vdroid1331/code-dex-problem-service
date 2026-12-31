// The problems about machine learning, which build.py made from source/*.md, and a course by TensorTonic. See README.md
const course = require('./course.json');
const problems = require('./problems.json');

module.exports = [...problems, ...course].map(({ solutions, ...problem }) => ({ problem: { ...problem, companies: [] }, solutions }));
