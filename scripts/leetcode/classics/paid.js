// Statements of more problems that LeetCode sells, in our own words, from the files in paid/.
// A line with # and the slug begins a problem, and lines with ! at its end are constraints that aren't only formulas.
const fs = require('fs');
const path = require('path');

const FOLDER = path.join(__dirname, 'paid');

function read(text) {
    return text.split(/^# /m).slice(1).map(part => {
        const [slug, ...lines] = part.trimEnd().split('\n');
        const isRule = line => line.startsWith('! ');
        return [slug, { text: lines.filter(line => !isRule(line)).join('\n').trim(), rules: lines.filter(isRule).map(line => line.slice(2)) }];
    });
}

const all = fs.readdirSync(FOLDER).sort().flatMap(file => read(fs.readFileSync(path.join(FOLDER, file), 'utf8')));
const statements = new Map(all);
if(statements.size < all.length) throw new Error(`Twice in paid/: ${all.map(([slug]) => slug).filter((slug, i, slugs) => slugs.indexOf(slug) !== i).join(', ')}`);

/** The constraints of a statement that are only formulas, such as `1 <= n <= 100`. Those are facts, so they stay as they are. */
const formulasOf = html => [...(html.split('Constraints:')[1] ?? '').matchAll(/<li\b[^>]*>([^]*?)<\/li>/g)].map(([, text]) => text.trim())
    .filter(text => /^<code>(?:(?!<\/code>)[^])*<\/code>\.?$/.test(text));

/** Two or three of the tests as examples: about as long as those of the statement, and with different results. */
function pickExamples(tests, length) {
    const picked = [];
    const distance = ({ input }) => Math.abs(Math.log((input.length + 1) / (length + 1)));
    for(const test of [...tests].sort((a, b) => distance(a) - distance(b))) {
        if(picked.length < 3 && test.output.length <= 300 && !picked.some(({ output }) => output === test.output)) picked.push(test);
    }
    return picked.sort((a, b) => a.input.length - b.input.length);
}

module.exports = { formulasOf, pickExamples, statements };
