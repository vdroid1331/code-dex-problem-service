const fs = require('fs');
const path = require('path');

const { ARTICLE_TOPICS } = require('codedex-shared/contracts');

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
    const step = { id, title, after: [], read: [], solve: [], plans: [], text: '' };
    const words = [];
    for(const line of lines) {
        const [, key, value] = line.match(/^(after|read|solve|plan): (.+)$/) ?? [];
        if(key === 'plan') step.plans.push(parsePlan(value));
        else if(key) step[key].push(...toList(value));
        else words.push(line);
    }
    return { ...step, text: words.join('\n').trim() };
}

/** "SDE 1 / Trees: 4" are four problems of one section, and "Heaps: 5" five of the whole plan. */
function parsePlan(text) {
    const [, title, section, goal] = text.match(/^(.+?)(?: \/ (.+))?: (\d+)$/) ?? [];
    if(!title) throw new Error(`"${text}" is not "plan / section: number"`);
    return { title, ...(section && { section }), goal: Number(goal) };
}

const readFolder = (name, parse) => fs.readdirSync(path.join(FOLDER, name)).filter(file => file.endsWith('.md')).sort()
    .map(file => parse(file.replace(/^\d+-|\.md$/g, ''), fs.readFileSync(path.join(FOLDER, name, file), 'utf8')));

/** All articles and roadmaps, in the order of their file names, articles by topic. Throws if a step leads to something that isn't there. */
function readLearnFiles() {
    const articles = readFolder('articles', parseArticle).sort((a, b) => ARTICLE_TOPICS.indexOf(a.topic) - ARTICLE_TOPICS.indexOf(b.topic));
    const roadmaps = readFolder('roadmaps', parseRoadmap);
    const slugs = new Set(articles.map(({ slug }) => slug));
    for(const { slug, stages } of roadmaps) {
        const before = new Set();
        for(const { steps } of stages) {
            for(const { id, after, read } of steps) {
                if(before.has(id)) throw new Error(`The roadmap ${slug} has two steps "${id}"`);
                const missing = after.find(step => !before.has(step)) ?? read.find(article => !slugs.has(article));
                if(missing) throw new Error(`The step "${id}" of the roadmap ${slug} needs "${missing}", which isn't there`);
            }
            // Steps of one stage are next to each other, so none of them comes before another
            for(const { id } of steps) before.add(id);
        }
    }
    return { articles, roadmaps };
}

module.exports = { parseArticle, parseRoadmap, readLearnFiles };
