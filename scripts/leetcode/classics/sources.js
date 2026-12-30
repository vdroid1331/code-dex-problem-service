// Finds the files of a problem in the downloads. README.md says what belongs into the folder.
const fs = require('fs');
const path = require('path');

const byFolder = new Map();

/** Reads where each problem is: { slug: { doocs, walkccc } }, and what the dataset says about it. */
function openSources(folder) {
    if(byFolder.has(folder)) return byFolder.get(folder);
    const walkccc = new Map(fs.readdirSync(path.join(folder, 'walkccc/solutions')).map(name => [parseInt(name), path.join(folder, 'walkccc/solutions', name)]));
    const places = new Map();
    const solutions = path.join(folder, 'doocs/solution');
    for(const range of fs.readdirSync(solutions).filter(name => /^\d{4}-\d{4}$/.test(name))) {
        for(const name of fs.readdirSync(path.join(solutions, range))) {
            const doocs = path.join(solutions, range, name);
            const readme = path.join(doocs, 'README_EN.md');
            const [, number, title, slug] = fs.existsSync(readme) && fs.readFileSync(readme, 'utf8').match(/^# \[(\d+)\. (.*?)\]\(.*?\/problems\/([^/)]+)/m) || [];
            if(slug) places.set(slug, { slug, number: Number(number), title: title.replace(/ 🔒$/, ''), isPaid: / 🔒/.test(fs.readFileSync(readme, 'utf8').match(/^# \[.*$/m)[0]), doocs, walkccc: walkccc.get(Number(number)) });
        }
    }
    byFolder.set(folder, places);
    return places;
}

/** The dataset's { slug: item }, which has what users start with. */
function readDetails(folder) {
    return new Map(['ww-train.jsonl', 'ww-test.jsonl', 'ww-validation.jsonl'].flatMap(file =>
        fs.readFileSync(path.join(folder, file), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))).map(item => [item.title_slug, item]));
}

/** [{ name, code }] of the downloaded solutions with one of these extensions. */
function solutionFiles({ doocs, walkccc }, extension) {
    const read = (folder, from, pattern) => folder ? fs.readdirSync(folder).filter(name => pattern.test(name) && name.endsWith(`.${extension}`))
        .map(name => ({ name: `${from}/${name}`, code: fs.readFileSync(path.join(folder, name), 'utf8') })) : [];
    return [...read(doocs, 'doocs', /^Solution/), ...read(walkccc, 'walkccc', /^\d/)];
}

module.exports = { openSources, readDetails, solutionFiles };
