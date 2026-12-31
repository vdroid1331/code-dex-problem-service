// Questions with other numbers for each user and each day. Whoever has seen the answer today can solve them tomorrow, but not from memory.
const { toDay } = require('codedex-shared/contracts');

const createRandom = require('./random');

const ALL = ['money', 'shares', 'rates', 'counting', 'shapes', 'logic', 'charts'].flatMap(file => require(`./${file}`));
const GENERATORS = new Map(ALL.map(generator => [generator.name, generator]));

function generate(name, seed) {
    const { description, question, editorial } = GENERATORS.get(name).make(createRandom(`${name}:${seed}`));
    return { description, question: { ...question, generator: name }, editorial };
}

/** The problem as this user gets it on this day. Most are the same for everyone. */
function personalize(problem, userId = '', day = toDay()) {
    const name = problem.question?.generator;
    // Nothing makes it any more: then what was saved with the problem is still a whole question
    return GENERATORS.has(name) ? { ...problem, ...generate(name, `${userId}:${day}`), day } : problem;
}

module.exports = { ALL, generate, GENERATORS, personalize };
