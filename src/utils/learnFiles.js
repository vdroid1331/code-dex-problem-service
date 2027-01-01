const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const { ARTICLE_TOPICS, DIFFICULTIES, loopSchema, PROJECT_ENVIRONMENTS, PROJECT_TRACKS } = require('codedex-shared/contracts');

const { readProjectFolder } = require('./projectFolder');

const FOLDER = path.join(__dirname, '../../learn');
const WORDS_PER_MINUTE = 180;

/** learn/README.md explains both formats. */
function parseArticle(slug, text) {
    const [head, ...rest] = text.trim().split('\n---\n');
    const [title, topic, summary, quiz = ''] = head.trim().split('\n');
    const content = rest.join('\n---\n').trim();
    const name = topic?.trim();
    if(!title.startsWith('# ') || !ARTICLE_TOPICS.includes(name) || !summary || !content) throw new Error(`The article ${slug} needs a title, a topic, a summary and a text`);
    return { slug, title: title.slice(2).trim(), topic: name, summary: summary.trim(), quiz: toList(quiz.replace(/^quiz:/, '')), content, minutes: Math.max(1, Math.round(content.split(/\s+/).length / WORDS_PER_MINUTE)) };
}

const toList = text => text.split(',').map(item => item.trim()).filter(Boolean);

function parseRoadmap(slug, text) {
    const [head, ...stages] = text.trim().split(/^## /m);
    const [title, duration, ...summary] = head.trim().split('\n');
    return {
        slug, title: title.replace(/^# /, ''), duration: duration.trim(), summary: summary.join(' ').trim(),
        stages: stages.map(stage => {
            const [name, ...steps] = stage.trim().split(/^### /m);
            return { title: name.trim(), steps: steps.map(parseStep) };
        })
    };
}

/** "id: Title", then lines such as "read: an-article", and the rest is its text. */
function parseStep(text) {
    const [first, ...lines] = text.trim().split('\n');
    const [, id, title] = first.match(/^([a-z0-9-]+): (.+)$/) ?? [];
    if(!id) throw new Error(`A step needs an id and a title, and has "${first}"`);
    const step = { id, title, after: [], read: [], solve: [], build: [], plans: [], text: '' };
    const words = [];
    for(const line of lines) {
        const [, key, value] = line.match(/^(after|read|solve|build|plan): (.+)$/) ?? [];
        if(key === 'plan') step.plans.push(parsePlan(value));
        else if(key) step[key].push(...toList(value));
        else words.push(line);
    }
    return { ...step, text: words.join('\n').trim() };
}

/** Lines such as "track: Backend", an introduction, and a milestone below each "## id: Title". With `folder`, it is built here, and tests are the checklists. */
function parseProject(slug, text, folder) {
    const [head, ...milestones] = text.trim().split(/^## /m);
    const [about, ...rest] = head.split('\n---\n');
    const [title, ...lines] = about.trim().split('\n');
    const facts = {}, words = [];
    for(const line of lines) {
        const [, key, value] = line.match(/^(track|level|hours|skills|environment|run): (.+)$/) ?? [];
        if(key) facts[key] = value.trim();
        else words.push(line);
    }
    const { track, level, skills = '', environment, run } = facts;
    const project = { kind: !folder ? 'guided' : environment ? 'sandbox' : 'browser', slug, title: title.replace(/^# /, ''), summary: words.join(' ').trim(), track, level, hours: Number(facts.hours), skills: toList(skills), content: rest.join('\n---\n').trim(), milestones: milestones.map(milestone => parseMilestone(milestone, folder)) };
    if(folder) {
        project.workspace = { files: folder.files, setup: folder.setup, solution: folder.solution, ...(environment && { sandbox: { environment, command: run } }) };
        if(environment && (!(environment in PROJECT_ENVIRONMENTS) || !run)) throw new Error(`The project ${slug} needs an environment that is there, and a command to run`);
        const unused = Object.keys(folder.tests).find(name => !project.milestones.some(({ id }) => id === name));
        if(unused) throw new Error(`The project ${slug} has tests for "${unused}", which isn't a milestone`);
    }
    if(!project.summary || !project.content || !PROJECT_TRACKS.includes(track) || !DIFFICULTIES.includes(level) || !(project.hours > 0) || project.milestones.length === 0) {
        throw new Error(`The project ${slug} needs a summary, a track, a level, hours, an introduction and milestones`);
    }
    const ids = project.milestones.flatMap(({ id, checklist }) => [id, ...checklist.map(item => item.id)]);
    if(new Set(ids).size < ids.length) throw new Error(`The project ${slug} has the same milestone or item twice`);
    return project;
}

/** Lines with "- [ ]" are its checklist, and those with "> hint:" its hints. */
function parseMilestone(text, folder) {
    const { id, title, read, solve, text: body } = parseStep(text);
    const hints = [], checklist = [], words = [];
    for(const line of body.split('\n')) {
        if(line.startsWith('- [ ] ')) checklist.push({ id: toItemId(id, line.slice(6)), text: line.slice(6) });
        else if(line.startsWith('> hint: ')) hints.push(line.slice(8));
        else words.push(line);
    }
    const tests = folder?.tests[id];
    if(tests) checklist.push(...tests.map(({ name }) => ({ id: toItemId(id, name), text: name })));
    if(checklist.length === 0 || (folder && checklist.length !== tests?.length)) throw new Error(`The milestone "${id}" has no checklist`);
    return { id, title, read, solve, hints, checklist, ...(tests && { tests }), text: words.join('\n').trim() };
}

/** From its text, so that an item keeps its mark when others are added or moved. */
const toItemId = (milestone, text) => createHash('sha256').update(`${milestone}:${text}`).digest('hex').slice(0, 12);

/** Lines such as "role: SDE 1", a summary, and the rounds, each below its "## Title". */
function parseLoop(slug, text) {
    const [head, ...rounds] = text.trim().split(/^## /m);
    const [title, ...lines] = head.trim().split('\n');
    const { facts: { role, company, asOf, source = [] }, words: summary } = readFacts(lines, ['role', 'company', 'asOf', 'source']);
    const loop = {
        slug, title: title.replace(/^# /, ''), role: role?.[0], company: company?.[0], asOf: asOf?.[0], summary,
        sources: source.map(line => {
            const [name, url] = line.split(' | ');
            return { title: name, url };
        }),
        rounds: rounds.map(round => parseRound(slug, round))
    };
    const { success, error } = loopSchema.safeParse(loop);
    if(!success) throw new Error(`The loop ${slug} is wrong: ${error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join(', ')}`);
    if(!summary || (loop.company && (!loop.asOf || loop.sources.length === 0 || loop.sources.some(({ url }) => !url?.startsWith('https://'))))) throw new Error(`The loop ${slug} needs a summary, and for a company also sources and when they were read`);
    return loop;
}

/** "questions: Aptitude 10, Logic 5", "problems: 2 coding, medium, Backend" with a level and tags if it has any, and plans to prepare with. */
function parseRound(slug, text) {
    const [title, ...lines] = text.trim().split('\n');
    const { facts: { minutes, questions, problems, plan = [] }, words } = readFacts(lines, ['minutes', 'questions', 'problems', 'plan']);
    const round = { title: title.trim(), minutes: Number(minutes?.[0]), text: words, plans: plan.map(line => {
        const [name, section] = line.split(' / ');
        return { title: name, ...(section && { section }) };
    }) };
    if(questions) {
        round.questions = toList(questions[0]).map(item => {
            const [, tag, count] = item.match(/^(.+) (\d+)$/) ?? [];
            if(!tag) throw new Error(`The loop ${slug} has "${item}", which is not "tag number"`);
            return { tag, count: Number(count) };
        });
    }
    if(problems) {
        const [first, ...rest] = toList(problems[0]);
        const [, count, kind] = first.match(/^(\d+) (\w+)$/) ?? [];
        const difficulty = DIFFICULTIES.find(level => level === rest[0]);
        const tags = difficulty ? rest.slice(1) : rest;
        round.problems = { kind, count: Number(count), ...(difficulty && { difficulty }), ...(tags.length > 0 && { tags }) };
    }
    return round;
}

/** Splits lines such as "minutes: 45" from the text around them. A name can be there several times. */
function readFacts(lines, names) {
    const facts = {}, words = [];
    for(const line of lines) {
        const [, name, value] = line.match(/^(\w+): (.+)$/) ?? [];
        if(names.includes(name)) (facts[name] ??= []).push(value.trim());
        else words.push(line);
    }
    return { facts, words: words.join(' ').trim() };
}

/** "SDE 1 / Trees: 4" are four problems of one section, and "Heaps: 5" five of the whole plan. */
function parsePlan(text) {
    const [, title, section, goal] = text.match(/^(.+?)(?: \/ (.+))?: (\d+)$/) ?? [];
    if(!title) throw new Error(`"${text}" is not "plan / section: number"`);
    return { title, ...(section && { section }), goal: Number(goal) };
}

const readFolder = (name, parse) => fs.readdirSync(path.join(FOLDER, name)).filter(file => file.endsWith('.md')).sort()
    .map(file => parse(file.replace(/^\d+-|\.md$/g, ''), fs.readFileSync(path.join(FOLDER, name, file), 'utf8')));

/** All articles, roadmaps, projects and loops, in the order of their file names, articles by topic. Throws if a step leads to something that isn't there. */
function readLearnFiles() {
    const articles = readFolder('articles', parseArticle).sort((a, b) => ARTICLE_TOPICS.indexOf(a.topic) - ARTICLE_TOPICS.indexOf(b.topic));
    const roadmaps = readFolder('roadmaps', parseRoadmap);
    // Those that are built here are folders
    const folders = fs.readdirSync(path.join(FOLDER, 'projects'), { withFileTypes: true }).filter(entry => entry.isDirectory()).map(({ name }) => path.join(FOLDER, 'projects', name)).sort();
    const builtHere = folders.map(folder => parseProject(path.basename(folder).replace(/^\d+-/, ''), fs.readFileSync(path.join(folder, 'project.md'), 'utf8'), readProjectFolder(folder)));
    const projects = [...readFolder('projects', parseProject), ...builtHere].sort((a, b) => PROJECT_TRACKS.indexOf(a.track) - PROJECT_TRACKS.indexOf(b.track));
    const slugs = new Set(articles.map(({ slug }) => slug));
    const built = new Set(projects.map(({ slug }) => slug));
    for(const { slug, milestones } of projects) {
        const missing = milestones.flatMap(({ read }) => read).find(article => !slugs.has(article));
        if(missing) throw new Error(`The project ${slug} needs the article "${missing}", which isn't there`);
    }
    for(const { slug, stages } of roadmaps) {
        const before = new Set();
        for(const { steps } of stages) {
            for(const { id, after, read, build } of steps) {
                if(before.has(id)) throw new Error(`The roadmap ${slug} has two steps "${id}"`);
                const missing = after.find(step => !before.has(step)) ?? read.find(article => !slugs.has(article)) ?? build.find(project => !built.has(project));
                if(missing) throw new Error(`The step "${id}" of the roadmap ${slug} needs "${missing}", which isn't there`);
            }
            // Steps of one stage are next to each other, so none of them comes before another
            for(const { id } of steps) before.add(id);
        }
    }
    return { articles, roadmaps, projects, loops: readFolder('loops', parseLoop) };
}

module.exports = { parseArticle, parseLoop, parseProject, parseRoadmap, readLearnFiles };
