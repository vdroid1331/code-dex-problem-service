// Says how much of everything that can be imported is in the database. Changes nothing.
// Usage: npm run seed:status
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const { hideSecretsInOutput } = require('codedex-shared/server');

const { ATLAS_DB_URL } = require('../src/config/server.config');
const { Problem, ProblemList } = require('../src/models');
const { readPlans } = require('./plans/seedPlans');

const DATA = path.join(__dirname, '../data');
const SAMPLES = ['problems', 'questions', 'systems', 'hr', 'tables', 'backend', 'frontend'];

const readData = file => fs.existsSync(path.join(DATA, file)) ? JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8')) : undefined;

async function main() {
    await mongoose.connect(ATLAS_DB_URL);
    const titles = new Set(await Problem.distinct('title'));
    const lists = new Set(await ProblemList.distinct('title', { ownerId: { $exists: false } }));
    const samples = SAMPLES.flatMap(name => require(`./${name}`)).map(({ problem }) => problem.title);
    const rows = [
        ['Problems and questions of CodeDex', samples, titles, 'seed'],
        ['LeetCode', readData('leetcode.json')?.map(({ title }) => title), titles, 'seed-leetcode'],
        ['Deep-ML', readData('ml.json')?.map(({ title }) => title), titles, 'seed-ml'],
        ['Study plans', readPlans().map(({ title }) => title), lists, 'seed']
    ];
    console.log(`In the database "${mongoose.connection.name}" at ${mongoose.connection.host}:`);
    for(const [name, all, there, command] of rows) {
        const count = all?.filter(title => there.has(title)).length;
        const text = all ? `${count} of ${all.length}${count < all.length ? `   make ${command} adds the others` : ''}` : 'the file is missing, see scripts/leetcode/README.md and scripts/ml/README.md';
        console.log(`  ${name.padEnd(35)}${text}`);
    }
    const images = readData('images-manifest.json');
    console.log(`  ${'Pictures of statements'.padEnd(35)}${images ? `${Object.keys(images.images).length} on this computer` : 'none yet   make images downloads them'}`);
    console.log(`  ${'All problems there'.padEnd(35)}${await Problem.estimatedDocumentCount()}`);
}

hideSecretsInOutput(); // an error can have the address of the database in it
main().catch(error => {
    console.error(error);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
