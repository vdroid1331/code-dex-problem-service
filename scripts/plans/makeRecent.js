// Makes scripts/plans/recent.json: what companies asked lately, and which topics that was about.
// Usage: npm run plans:recent [-- <folder with the lists>]
// Without a folder, it downloads the newest lists. They have no license, so we only take facts from
// them: which problem, in which period, and how often. Which problems go into a plan is our choice.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SOURCE = 'https://github.com/liquidslr/leetcode-company-wise-problems.git';
const PERIODS = [
    { file: '1. Thirty Days.csv', section: 'Last 30 days' },
    { file: '2. Three Months.csv', section: 'Last 3 months' },
    { file: '3. Six Months.csv', section: 'Last 6 months' }
];
const ALL = '5. All.csv';
// With fewer in six months, there is no plan: a handful of problems is no pattern
const MIN_PROBLEMS = 10;
const MAX_PROBLEMS = 100;
// So that a long first section leaves room for the others
const MAX_PER_SECTION = 40;
const PATTERNS = 8;
// Shares of fewer problems jump around by chance, so there is nothing to compare
const MIN_TO_COMPARE = 25;
/** Where the lists use another name than the company, or than our other plans. */
const NAMES = { 'DE Shaw': 'D. E. Shaw', 'EPAM Systems': 'EPAM', Nvidia: 'NVIDIA', tcs: 'TCS', 'Walmart Labs': 'Walmart' };

/** Newer names of topics that our problems have with the older one. */
const TOPICS = { 'Graph Theory': 'Graph', 'Union-Find': 'Union Find' };

/** Values can be in quotes, with commas and doubled quotes inside. */
function parseCsv(text) {
    const [head, ...rows] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
        .map(line => [...`,${line}`.matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain));
    return rows.map(row => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])));
}

const toTopics = text => [...new Set(text.split(',').map(topic => topic.trim()).filter(Boolean).map(topic => TOPICS[topic] ?? topic))];

function readList(folder, file) {
    const name = path.join(folder, file);
    if(!fs.existsSync(name)) return [];
    return parseCsv(fs.readFileSync(name, 'utf8')).flatMap(({ Link = '', Frequency, Topics = '' }) => {
        const slug = Link.match(/\/problems\/([a-z0-9-]+)\/?$/)?.[1];
        return slug ? [{ slug, frequency: Number(Frequency), topics: toTopics(Topics) }] : [];
    });
}

const byFrequency = (a, b) => b.frequency - a.frequency || a.slug.localeCompare(b.slug);

/** The most frequent ones of each period, in the section of the shortest period that has them. */
function choose(periods) {
    const seen = new Set();
    const items = [];
    for(const [i, problems] of periods.entries()) {
        const fresh = problems.filter(({ slug }) => !seen.has(slug)).sort(byFrequency);
        for(const { slug } of fresh) seen.add(slug);
        const left = MAX_PROBLEMS - items.length;
        const room = i < periods.length - 1 ? Math.min(MAX_PER_SECTION, left) : left;
        items.push(...fresh.slice(0, room).map(({ slug }) => ({ slug, section: PERIODS[i].section })));
    }
    return items;
}

/** The share of problems with a topic, in percent, and what it was among the older ones. One problem is no pattern. */
function toPatterns(recent, older) {
    const count = (problems, topic) => problems.filter(({ topics }) => topics.includes(topic)).length;
    const share = (problems, topic) => Math.round(count(problems, topic) / problems.length * 100);
    const canCompare = recent.length >= MIN_TO_COMPARE && older.length >= MIN_TO_COMPARE;
    return [...new Set(recent.flatMap(({ topics }) => topics))].filter(topic => count(recent, topic) > 1)
        .map(topic => ({ topic, share: share(recent, topic), ...(canCompare && { before: share(older, topic) }) }))
        .sort((a, b) => b.share - a.share || a.topic.localeCompare(b.topic))
        .slice(0, PATTERNS);
}

/** Undefined if there is too little. */
function toPlan(folder, company, asOf) {
    const periods = PERIODS.map(({ file }) => readList(folder, file));
    // Each period should contain the shorter ones, but some lists don't
    const recent = [...new Map(periods.flat().map(problem => [problem.slug, problem])).values()];
    if(recent.length < MIN_PROBLEMS) return undefined;
    const slugs = new Set(recent.map(({ slug }) => slug));
    const items = choose(periods);
    const older = readList(folder, ALL).filter(({ slug }) => !slugs.has(slug));
    return {
        title: `Asked at ${company}`,
        description: `${items.length < recent.length ? `${items.length} of the ${recent.length}` : `All ${items.length}`} problems that candidates reported from ${company} in the six months before ${toDate(asOf)}. The latest and most frequent come first.`,
        recent: { company, asOf, reported: recent.length, patterns: toPatterns(recent, older) },
        items
    };
}

const toDate = day => new Date(day).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/** What most companies have asked in six months. */
function toCommonPlan(folders, asOf) {
    const counts = new Map();
    for(const folder of folders) {
        for(const problem of new Map(PERIODS.flatMap(({ file }) => readList(folder, file)).map(problem => [problem.slug, problem])).values()) {
            counts.set(problem.slug, { ...problem, frequency: (counts.get(problem.slug)?.frequency ?? 0) + 1 });
        }
    }
    const several = [...counts.values()].filter(({ frequency }) => frequency >= 5).sort(byFrequency);
    const sectionOf = ({ frequency }) => frequency >= 20 ? 'By 20 or more companies' : frequency >= 10 ? 'By 10 to 19 companies' : 'By 5 to 9 companies';
    return {
        title: 'Asked at Many Companies',
        description: `The problems that candidates reported from the most companies in the six months before ${toDate(asOf)}. Start here if you don't know yet where you will interview.`,
        recent: { asOf, reported: several.length, patterns: toPatterns(several, []) },
        items: several.slice(0, MAX_PROBLEMS).map(problem => ({ slug: problem.slug, section: sectionOf(problem) }))
    };
}

function makePlans(root, asOf) {
    const folders = fs.readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(({ name }) => name);
    const plans = folders.map(name => toPlan(path.join(root, name), NAMES[name] ?? name, asOf)).filter(Boolean)
        .sort((a, b) => b.recent.reported - a.recent.reported || a.title.localeCompare(b.title));
    return [toCommonPlan(folders.map(name => path.join(root, name)), asOf), ...plans];
}

/** With one problem per line, so that a new version is easy to compare. */
function write(plans) {
    const file = path.join(__dirname, 'recent.json');
    fs.writeFileSync(file, `${JSON.stringify(plans.map(({ items, ...plan }) => {
        const sections = {};
        for(const { slug, section } of items) (sections[section] ??= []).push(slug);
        return { ...plan, sections };
    }), null, 2)}\n`);
    console.log(`Wrote ${plans.length} plans with data of ${plans[0].recent.asOf} to ${path.relative(process.cwd(), file)}`);
}

function main(folder) {
    const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
    const temporary = folder ? undefined : fs.mkdtempSync(path.join(os.tmpdir(), 'codedex-lists-'));
    try {
        if(temporary) git('clone', '--quiet', '--depth', '1', SOURCE, temporary);
        const root = temporary ?? folder;
        write(makePlans(root, git('-C', root, 'log', '-1', '--format=%cs')));
    } finally {
        if(temporary) fs.rmSync(temporary, { recursive: true, force: true });
    }
}

if(require.main === module) main(process.argv[2]);

module.exports = { makePlans, parseCsv };
