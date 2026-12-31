const assert = require('node:assert');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const slugify = require('../../src/utils/slugify');
const questions = require('.');

// Seeding goes by title, so one would overwrite the other. The file isn't in the repository
const downloaded = path.join(__dirname, '../../data/leetcode.json');
test('No question has the title of a LeetCode problem', { skip: !existsSync(downloaded) }, () => {
    const titles = new Set([...readFileSync(downloaded, 'utf8').matchAll(/"title": ?"([^"]+)"/g)].map(([, title]) => slugify(title)));
    assert.ok(titles.size > 1000);
    assert.deepStrictEqual(questions.filter(({ problem }) => titles.has(slugify(problem.title))).map(({ problem }) => problem.title), []);
});
