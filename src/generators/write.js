// What the generators have in common: how questions, numbers and formulas are written
const slugify = require('../utils/slugify');

const round = (value, digits = 2) => Number(value.toFixed(digits));
/** A formula within a line. */
const f = tex => `\`\\(${tex}\\)\``;
const gcd = (a, b) => b === 0 ? Math.abs(a) : gcd(b, a % b);
const lcm = (a, b) => a / gcd(a, b) * b;
const range = (from, to, step = 1) => Array.from({ length: Math.max(Math.floor((to - from) / step) + 1, 0) }, (_, i) => from + i * step);
const sum = list => list.reduce((a, b) => a + b, 0);
const factorial = n => n <= 1 ? 1 : n * factorial(n - 1);
const choose = (n, k) => k < 0 || k > n ? 0 : Math.round(range(1, k).reduce((all, i) => all * (n - k + i) / i, 1));
/** In lowest terms, as a formula. */
const fraction = (a, b) => b / gcd(a, b) === 1 ? String(a / b) : f(`\\frac{${a / gcd(a, b)}}{${b / gcd(a, b)}}`);
const ratio = (...parts) => { const d = parts.reduce(gcd); return parts.map(part => part / d).join(' : '); };
/** All orders of a list. Only for short ones. */
const permutations = list => list.length <= 1 ? [list] : list.flatMap((item, i) => permutations(list.filter((_, j) => j !== i)).map(rest => [item, ...rest]));
const isClose = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a));

const NAMES = ['Asha', 'Ben', 'Chen', 'Divya', 'Elif', 'Farid', 'Grace', 'Hugo', 'Ines', 'Kofi', 'Lena', 'Mira', 'Nils', 'Omar', 'Priya', 'Ravi', 'Sara', 'Tomas', 'Vera', 'Yusuf'];

/**
 * A question with a number. Others than whole ones are rounded to two decimals.
 * @param proof finds the answer again in another way. Only the tests use it
 */
function number(text, answer, unit, editorial, proof) {
    const isWhole = isClose(answer, Math.round(answer));
    return {
        description: isWhole ? text : `${text}\n\nRound to two decimals, if there are more.`,
        question: { type: 'number', answer: isWhole ? Math.round(answer) : round(answer), tolerance: isWhole ? 0 : 0.01, unit },
        editorial, proof: () => isClose(proof(), answer)
    };
}

/** A question with four options. `wrong` are typical mistakes. Those that are right by accident, or there already, are left out. */
function options(text, right, wrong, editorial, proof, { isShuffled = true } = {}) {
    const others = [...new Set(wrong.map(String))].filter(option => option !== String(right)).slice(0, 3);
    if(others.length < 3) throw new Error(`Too few wrong options for: ${text}`);
    return {
        description: text,
        question: { type: 'options', hasSeveral: false, isShuffled, options: [{ text: String(right), isRight: true }, ...others.map(text => ({ text, isRight: false }))] },
        editorial, proof
    };
}

/** For options that have to stay in order, such as the days of a week. */
function sorted(text, all, right, editorial, proof) {
    return { description: text, question: { type: 'options', hasSeveral: false, isShuffled: false, options: all.map(text => ({ text, isRight: text === right })) }, editorial, proof };
}

/** A generator. `make` gets random numbers, and calls one of the three above. */
const generator = subject => (title, difficulty, tag, make) => ({ name: slugify(title), title, difficulty, tags: [subject, tag], make });

module.exports = { choose, f, factorial, fraction, gcd, generator, isClose, lcm, NAMES, number, options, permutations, range, ratio, round, sorted, sum };
