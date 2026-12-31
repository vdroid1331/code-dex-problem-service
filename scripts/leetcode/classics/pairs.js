// Our own solutions for problems where nobody published one, from the files in pairs/: a fast one, and a simple one
// that tries everything and only sees small tests. build.js trusts the fast one where both agree on those. Where there
// is one published solution, the simple one is enough.
// "# == slug" begins a problem, and "# -- simple" its second solution.
const fs = require('fs');
const path = require('path');

const FOLDER = path.join(__dirname, 'pairs');

const pairs = new Map(fs.readdirSync(FOLDER).filter(name => name.endsWith('.py')).sort().flatMap(file =>
    fs.readFileSync(path.join(FOLDER, file), 'utf8').split(/^# == /m).slice(1).map(part => {
        const [slug] = part.split('\n', 1);
        const [fast, simple] = part.slice(slug.length).split(/^# -- simple$/m);
        if(!simple) throw new Error(`${slug} has no simple solution`);
        const known = fast.trim() ? [{ name: `pairs/${file} ${slug}`, code: fast.trim() }] : [];
        return [slug, [...known, { name: `pairs/${file} ${slug} (simple)`, code: simple.trim(), isSlow: true }]];
    })));

module.exports = pairs;
