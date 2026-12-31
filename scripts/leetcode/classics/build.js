// Adds the problems of specs.js to data/leetcode.json, and with --auto, those that auto.js can describe.
// --paid does the same for problems that LeetCode sells. Their statements come from paid/, in our own words.
// README.md has the steps.
// Usage: node build.js <folder with the downloads> <file> [--auto | --paid] [slugs]
// With slugs, --auto and --paid also print what is wrong with the refused ones.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const { toMarkdown, examplesOf, pickTests } = require('../convert');
const { hasType, parseArguments, parseLiteral, toStdin, toStdout } = require('../literals');
const verify = require('../verify');
const { LANGUAGES, parseMethod, simpleClass, toCode } = require('./adapters');
const { autoSpec } = require('./auto');
const hints = require('./hints');
const own = require('./own');
const paid = require('./paid');
const paidSpecs = require('./paidSpecs');
const pairs = require('./pairs');
const { Random } = require('./random');
const { openSources, readDetails, solutionFiles } = require('./sources');
const specs = require('./specs');

/** How the input of these looks, below the statement. */
const NOTES = {
    class: 'The input has the arguments of the constructor, then the number of calls, and then one call per line. The output has what each call returned, and `null` for those that return nothing.',
    hasCycle: 'The input also has `pos`, the index of the node that the last one points to, or `-1` for none. Your code doesn\'t get it.',
    detectCycle: 'The input also has `pos`, the index of the node that the last one points to, or `-1` for none. Your code doesn\'t get it. The output is the index of the node that you return, or `-1` for `null`.',
    intersection: 'The input has both lists, and how many nodes each has before they meet. The output is the index in the first list of the node that you return, or `-1` for `null`.',
    copyRandomList: 'In the input and output, `-1` stands for a random pointer that is `null`.',
    ...Object.fromEntries(['naryLevelOrder', 'naryPreorder', 'naryPostorder', 'naryDepth', 'naryDiameter', 'serializeNary', 'encodeNary', 'cloneNary'].map(name =>
        [name, 'The input has the nodes level by level, and `null` after the children of each node.'])),
    naryRoot: 'The input is the whole tree, level by level, with `null` after the children of each node. Your code gets its nodes in the order of their values. The output is the tree below the node that you return.',
    nextPointers: 'The output has each level as the `next` pointers connect it, with `#` at its end.',
    commonAncestorOrNone: 'The input has the tree, and the values of `p` and `q`. The output is the value of the node that you return.',
    charWords: 'The input and output are strings, but your code gets a list of characters.',
    circularList: 'The input has the values from `head` on. The output has the circle that you return, from its smallest value on.',
    immutableList: 'The input has the values of the list, and the output those that your code prints, in their order.',
    parentTree: 'The input has the tree, and the values of `p` and `q`. The output is the value of the node that you return.',
    commonAncestorOfAll: 'The input has the tree, and the values of `nodes`. The output is the value of the node that you return.',
    webCrawler: 'The input has all pages, and `edges[i] = [a, b]` for a link from page `a` to page `b`. Your code only gets `startUrl` and `htmlParser`.',
    hiddenMajority: 'The input has the array, which your code doesn\'t get.',
    guessWord: 'The input has the secret word, which your code doesn\'t get.',
    freeTime: 'Your code gets and returns objects with `start` and `end`.',
    robotRoom: 'The input has the room, where `1` is a free cell, and where the robot starts. Your code doesn\'t get them. The output is how many cells it cleaned.',
    hiddenShips: 'The input also has all ships, which your code doesn\'t get.',
    binaryMatrix: 'The input has the matrix, which your code only gets as `binaryMatrix`.',
    hiddenGrid: 'The input has the grid, where `0` is a blocked cell, and where the robot and its goal are. Your code only gets `master`.',
    hiddenCosts: 'The input has the grid with the costs, where `0` is a blocked cell. The robot starts at `(r1, c1)`, and its goal is `(r2, c2)`. Your code only gets `master`.',
    circularStreet: 'The input has the doors, where `1` is an open one. Your code only gets `street` and `k`.',
    circularStreet2: 'The input has the doors, where `1` is an open one. Your code only gets `street` and `k`.',
    categories: 'The input has the category of each thing, which your code doesn\'t get.',
    bigArray: 'The input has the number of each block, and the index after its end. Your code doesn\'t get them.',
    bitStream: 'The input has the first bits of the stream, which start again from there. Your code doesn\'t get them.',
    customFunction: 'Your code doesn\'t get `function_id`.',
    fontInfo: 'The input also has the widths of the letters from a to z in the font size 1. A letter in the font size `s` is `s` times as wide, and `2 * s` high.',
    rand10: 'The output has what your function returned in `n` calls. As it is random, yours can be different.',
    commonSetBits: 'The input has `n`, which your code doesn\'t get.',
    commonBits: 'The input has `n`, which your code doesn\'t get.',
    read4: 'The output is what your function wrote to `buf`, up to the number of characters that it returned.',
    toDoublyList: 'The input has the tree level by level. The output has the values of the list from `head` on, until it comes back there.',
    successorByParent: 'The input has the tree, and the value of `node`. The output is the value of the node that you return.',
    rerootTree: 'The input has the tree, and the value of `leaf`.',
    expressionTree: 'The input is the expression, and the output has the nodes of your tree level by level. It can be another one than here, if it stands for the same.',
    equalExpressions: 'The input has the nodes of both trees level by level.',
    quadTreeOr: 'The input and output have the nodes level by level, as `[isLeaf,val]`. For a node that isn\'t a leaf, the output always has `[0,1]`.',
    ropeTree: 'The input has the nodes level by level. A number is the `len` of a node with children, and letters are the `val` of a leaf.',
    randomTree: 'The input and output have the nodes level by level, as `[val,random]`, where `random` is the place of a node in this list, counted from 0.',
    listToArray: 'The input has the values of the list.',
    listToArrayFromAny: 'The input has the values of the list, and the value of the node that your code gets.',
    multilevelList: 'The input has the lists level by level. `null` ends a list, and one more `null` comes for each node above the next list that has none below it. The output has the values of your list.',
    polynomials: 'The input and output have the terms as `[coefficient,power]`.',
    splitCircle: 'The input has the values from `list` on, and the output those of the two circles.',
    employees: 'Your code gets objects of the class `Employee`.',
    nodeInCopy: 'The input has the tree, and the value of `target`. The output is the value of the node that you return, if it is the right one of the copy.',
    nearestRight: 'The input has the tree, and the value of `u`. The output is the value of the node that you return.',
    wrongPointer: 'The input has the correct tree, and the values of the two nodes. The right child of `fromNode` becomes `toNode` before your code gets the tree.',
    moveSubtree: 'The input has the nodes level by level, with `null` after the children of each one, and the values of `p` and `q`.',
    nestedIterator: 'The output has all that `next()` returned, until `hasNext()` was false.',
    sparseVectors: 'The output is the product of the two vectors in the input.',
    treeBuilder: 'The output is what `evaluate()` returns for the root of your tree.',
    shortUrls: 'The output is what `decode` returns for the result of `encode`.',
    sourceLines: 'The input is one line, with quotation marks around each line of the source. So is the output.',
    boardWithSpaces: 'The input is one line, with quotation marks around each row.',
    crossword: 'The input has all rows of the board on one line, with quotation marks around each row.',
    wordChunks: 'The input has all chunks on one line, with quotation marks around each.',
    pathTree: 'In the input, `\\n` and `\\t` are written as two characters each. Your code gets a new line and a tab.',
    printInOrder: 'The input says in which order the threads start: 1 calls `first`, 2 calls `second`, and 3 calls `third`.',
    fooBar: 'Each method runs in a thread of its own.',
    zeroEvenOdd: 'Each method runs in a thread of its own.',
    fizzBuzz: 'Each method runs in a thread of its own. The output has a comma between two items.',
    water: 'There is a thread for each letter of the input. The output has the atoms in the order in which they were released. Yours can be another right one.',
    philosophers: 'Each philosopher is a thread that eats `n` times. The output has `[philosopher,fork,action]`, where fork 1 is the left one and 2 the right one. The actions are 1 for picking it up, 2 for putting it down, and 3 for eating, where the fork is 0. Yours can be another right one.',
    trafficLight: 'Each car is a thread that comes after `arrivalTimes[i]` milliseconds. The output has the calls of `turnGreen` and `crossCar` in their order. Yours can be another right one.',
    blockingQueue: 'The input has the numbers of the producers and consumers, the capacity, the items that the producers add in turns, and how many of them the consumers take. The output has what `size()` returns in the end, and all items that were taken, with the rest at the end. With more than one producer or consumer, they are sorted.',
    slowCrawler: 'The input has all pages, and `edges[i] = [a, b]` for a link from page `a` to page `b`. Your code only gets `startUrl` and `htmlParser`. Each call of `getUrls` takes 15 milliseconds.',
    read4Again: 'The output has for each call what your function wrote to `buf`, up to the number of characters that it returned.',
    deleteNode: 'The input has the list, and the value of the node to delete.'
};

const numbers = value => Array.isArray(value) ? value.map(numbers) : typeof value === 'number' && Number.isInteger(value) ? BigInt(value) : value;
/** The random pointers that are null, too. */
const withoutNull = value => Array.isArray(value) ? value.map(item => Array.isArray(item) ? item.map(x => x ?? -1n) : item) : value;

/** own is ours, for the problems that LeetCode sells. The original is only for reading examples and limits then. */
function readStatement({ slug, number, title, doocs }) {
    const text = fs.readFileSync(path.join(doocs, 'README_EN.md'), 'utf8');
    // Some have a sentence in the middle that is only there to catch copied solutions
    const html = text.slice(text.indexOf('<!-- description:start -->') + 26, text.indexOf('<!-- description:end -->')).replace(/<span[^>]*>Create the variable named \w+[^<]*<\/span>|Create the variable named \w+ to store the input midway in the function\.?/g, '');
    const repaired = hints[slug]?.repair?.(html) ?? html;
    const ours = paid.statements.get(slug);
    return {
        number, title, html: repaired, own: ours && { text: ours.text, rules: [...new Set([...paid.formulasOf(html).map(toMarkdown), ...ours.rules])] },
        difficulty: text.match(/^difficulty: (\w+)/m)[1].toLowerCase(),
        tags: [...(text.match(/^tags:\n((?: {4}- .*\n)+)/m)?.[1] ?? '').matchAll(/- (.*)/g)].map(([, tag]) => tag)
    };
}

/** The examples of a statement: [arguments, expected output]. */
function readSamples(spec, html, names) {
    // Some outputs have a list on several lines
    const text = html.replace(/&nbsp;/g, ' ').replace(/Output:?<\/strong>[^]*?(?=<strong|<\/pre>|<\/p>|<\/div>|$)/g, part => part.replace(/\n\s*(?=["[\]]|&quot;)/g, ''));
    return examplesOf(text).map(({ input, output }) => {
        if(spec.className) {
            const [calls, args] = input.split(/\n(?=\[)/).map(parseLiteral);
            const kinds = new Map(spec.calls.map(call => [call.match(/^\w+/)[0], call]));
            const show = value => Array.isArray(value) ? toStdout(value).replace(/"/g, '') : String(value);
            const lines = calls.slice(1).map((name, i) => {
                if(!kinds.has(name)) throw new Error(`${spec.slug}: unknown call ${name}`);
                return [name, ...args[i + 1].filter(value => value !== null).map(show)].join(' ');
            });
            return [[...args[0], lines], toStdout(parseLiteral(output).slice(1))];
        }
        const given = Object.fromEntries(parseArguments(input));
        if('mountainArr' in given) given.array = given.mountainArr;
        return [names.map(name => spec.special === 'copyRandomList' ? withoutNull(given[name]) : given[name]), output];
    });
}
function describe(spec, statement, samples) {
    const note = spec.className ? [NOTES.class, spec.note].filter(Boolean).join(' ') : NOTES[spec.special];
    const suffix = note ? `\n\n**Input and output on CodeDex:** ${note}` : '';
    if(statement && !statement.own) return `${toMarkdown(statement.html.replace(/<!--[\s\S]*?-->/g, ''))}${suffix}`;
    const { text, rules } = statement?.own ?? own[spec.slug];
    const examples = samples.map(({ shown, output }, i) => `**Example ${i + 1}:**\n\n${shown}\n**Output:** \`${output || '""'}\``);
    return [text, ...examples, `**Constraints:**\n\n${rules.map(rule => `- ${rule}`).join('\n')}`].join('\n\n') + suffix;
}

/** A problem without outputs yet. */
function prepare(spec, folder) {
    const { types, names, codeStubs } = toCode(spec);
    const premium = own[spec.slug];
    const statement = premium ? undefined : readStatement(openSources(folder).get(spec.slug));
    const toCase = (args, isSample, expected) => {
        // Examples have trees with missing nodes at the end
        const values = args.map((arg, i) => types[i] === 'TreeNode' ? numbers(arg).slice(0, arg.findLastIndex(item => item !== null) + 1) : numbers(arg));
        values.forEach((value, i) => {
            // Strings may have spaces around them here, which toStdin keeps
            if(types[i] !== 'string' && !hasType(value, types[i])) throw new Error(`${spec.slug}: ${names[i]} is no ${JSON.stringify(types[i])}: ${toStdout(value).slice(0, 80)}`);
        });
        const input = values.map((value, i) => toStdin(value, types[i])).join('\n');
        return { input, values, isSample, expected, shown: values.map((value, i) => `**${names[i]}:** \`${typeof value === 'string' && !value.startsWith('[') ? `"${value}"` : toStdout(value)}\`  \n`).join('') };
    };
    const given = spec.samples?.map(args => [args]) ?? readSamples(spec, statement.html, names);
    const samples = given.map(([args, expected]) => toCase(args, true, expected));
    if(samples.length === 0) throw new Error(`${spec.slug} has no examples`);
    const seen = new Set(samples.map(({ input }) => input));
    const hidden = spec.tests(new Random(spec.slug)).map(args => toCase(args, false)).filter(({ input }) => !seen.has(input) && seen.add(input));
    const { number, title, difficulty, tags } = premium ?? statement;
    return { spec, statement, samples, slug: spec.slug, number, title, difficulty, tags, checker: spec.checker, codeStubs, testCases: [...samples, ...hidden] };
}

/** Whether answers are right, by [checker, input, expected, actual]. Custom checkers run as in the evaluator, but all at once. */
function areRight(items) {
    const results = items.map(([checker, , expected, actual]) => {
        if(checker?.type === 'custom') return null;
        const [a, b] = [verify.normalize(actual), verify.normalize(expected)];
        if(a === b) return true;
        if(checker?.type === 'unordered') return sameItems(a, b);
        return checker?.type === 'float' && isClose(a, b, checker.tolerance);
    });
    const custom = items.filter((_, i) => results[i] === null);
    const program = 'import json, sys\nchecks = {}\nfor line in sys.stdin:\n    code, *args = json.loads(line)\n    if code not in checks:\n        exec(code, names := {})\n        checks[code] = names["check"]\n    print(int(checks[code](*args)))\n';
    const answers = [];
    // Not more than a string can hold at once
    for(let i = 0, lines; i < custom.length; i += lines.length) {
        lines = [];
        for(let length = 0; length < 5e7 && i + lines.length < custom.length; length += lines.at(-1).length) {
            const [checker, ...args] = custom[i + lines.length];
            lines.push(JSON.stringify([checker.code, ...args]));
        }
        answers.push(...execFileSync('python3', ['-I', '-c', program], { input: lines.join('\n'), encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n'));
    }
    let next = 0;
    return results.map(result => result ?? answers[next++] === '1');
}
const tokens = text => text.match(/[[\],]|[^\s[\],]+/g) ?? [];
function isClose(actual, expected, tolerance) {
    const [a, b] = [tokens(actual), tokens(expected)];
    return a.length === b.length && b.every((wanted, i) => a[i] === wanted || Math.abs(Number(a[i]) - Number(wanted)) <= tolerance * Math.max(1, Math.abs(Number(wanted))));
}
function sameItems(actual, expected) {
    try {
        const key = text => JSON.stringify(parseLiteral(text).map(item => toStdout(item, true)).sort());
        return key(actual) === key(expected);
    } catch {
        return false;
    }
}

/** Every known solution: { language, name, code }. Ours are in solutions/. */
function solutionsOf({ slug }, folder) {
    const extensions = { CPP: 'cpp', JAVA: 'java', PYTHON: 'py', JAVASCRIPT: 'js', TYPESCRIPT: 'ts', C: 'c', GO: 'go' };
    const place = openSources(folder).get(slug);
    const ours = extension => {
        const file = path.join(__dirname, 'solutions', `${slug}.${extension}`);
        return fs.existsSync(file) ? [{ name: `solutions/${path.basename(file)}`, code: fs.readFileSync(file, 'utf8') }] : [];
    };
    return LANGUAGES.flatMap(language => {
        const extension = extensions[language];
        const files = [...solutionFiles(place, extension), ...ours(extension)];
        if(language === 'PYTHON' && pairs.has(slug)) files.push(...pairs.get(slug));
        // JavaScript is TypeScript, and TypeScript without its types is JavaScript
        if(language === 'TYPESCRIPT') files.push(...ours('js'));
        const other = { JAVASCRIPT: 'ts', TYPESCRIPT: 'js' }[language];
        if(other && files.length === 0) files.push(...solutionFiles(place, other).map(file => ({ ...file, code: language === 'JAVASCRIPT' ? verify.withoutTypes(file.code)[0] ?? '' : file.code })));
        return files.map(file => ({ ...file, language }));
    });
}

/** Those that try everything only get small tests. */
const testsOf = ({ testCases }, isSlow) => isSlow ? testCases.filter(({ input, isSample }) => isSample || input.length <= SMALL) : testCases;
const SMALL = 90;

const runs = output => output?.startsWith('=');

const BATCH = 60;

async function main([folder, outputFile, ...rest]) {
    const isPaid = rest[0] === '--paid';
    const isAuto = isPaid || rest[0] === '--auto';
    const only = rest[isAuto ? 1 : 0]?.split(',');
    const isWanted = ({ slug }) => !only || only.includes(slug);
    if(!isAuto) {
        const problems = await build(specs.filter(isWanted).map(spec => prepare(spec, folder)), folder);
        await checkOthers(problems);
        report(problems);
        return save(outputFile, problems);
    }

    const done = new Set([...specs, ...(only ? [] : JSON.parse(fs.readFileSync(outputFile, 'utf8')))].map(({ slug }) => slug));
    const { problems, refused } = prepareAuto(folder, slug => isWanted({ slug }) && !done.has(slug), isPaid);
    console.log(`${problems.length} problems to check, ${Object.values(refused).flat().length} refused`);
    for(let i = 0; i < problems.length; i += BATCH) {
        const { good, bad } = await checkAuto(await build(problems.slice(i, i + BATCH), folder), Boolean(only));
        save(outputFile, good);
        for(const [reason, slugs] of Object.entries(bad)) (refused[reason] ??= []).push(...slugs);
        console.log(`${Math.min(i + BATCH, problems.length)}/${problems.length}: ${good.length} are good`);
    }
    fs.writeFileSync(`${outputFile}.refused.json`, JSON.stringify(refused, null, 1));
}

/** Those that auto.js can describe, and why it can't do that with the others. */
function prepareAuto(folder, isWanted, isPaid = false) {
    const details = readDetails(folder);
    const known = new Map(['train.jsonl', 'test.jsonl'].flatMap(file => fs.readFileSync(path.join(folder, file), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)))
        .filter(({ task_id: slug }) => isWanted(slug)).map(item => [item.task_id, item.input_output]));
    const problems = [];
    const refused = {};
    for(const [slug, place] of openSources(folder)) {
        if(!isWanted(slug)) continue;
        try {
            if(place.isPaid !== isPaid) throw new Error(isPaid ? 'free' : 'LeetCode sells it');
            const spec = isPaid && paidSpecs.find(({ slug: other }) => other === slug);
            if(spec) {
                problems.push(prepare(spec, folder));
                continue;
            }
            const item = details.get(slug);
            if(item && !['Algorithms', 'Dynamic Programming'].includes(item.category)) throw new Error(`about ${item.category}`);
            const statement = readStatement(place);
            if(isPaid && !statement.own) throw new Error('no statement of ours in paid/');
            const read = input => Object.fromEntries(parseArguments(input));
            const samples = examplesOf(statement.html).map(({ input }) => read(input));
            const inputs = (known.get(slug) ?? []).flatMap(({ input }) => {
                try {
                    return [read(input)];
                } catch {
                    return []; // not a value
                }
            });
            problems.push(prepare(autoSpec(slug, item, statement, samples, inputs), folder));
        } catch(error) {
            (refused[error.message.replace(/^(can't read|promises|what is|no limits|no characters|unknown type|Unsupported type).*/s, only => only.slice(0, 160))] ??= []).push(slug);
        }
    }
    return { problems, refused };
}

/** Runs all solutions, and finds the output of each test. */
async function build(problems, folder) {
    const jobs = problems.flatMap(problem => solutionsOf(problem, folder).map(solution => ({ problem, ...solution })));
    const byLanguage = Object.groupBy(jobs, ({ language }) => language);
    const run = async language => {
        const own = byLanguage[language] ?? [];
        const results = await verify.runAll(language, own.map(({ problem, code, isSlow }, i) => verify.toJob(`${problem.slug}#${i}`,
            problem.codeStubs.find(stub => stub.language === language), verify.prepare(language, code), testsOf(problem, isSlow).map(({ input }) => input))));
        own.forEach((job, i) => {
            const outputs = results[`${job.problem.slug}#${i}`] ?? [];
            const places = new Map(testsOf(job.problem, job.isSlow).map((test, at) => [test, at]));
            job.outputs = job.problem.testCases.map(test => outputs[places.get(test)]);
            job.outputOf = new Map(job.problem.testCases.map((test, at) => [test, job.outputs[at]]));
        });
    };
    await Promise.all(['PYTHON', 'JAVASCRIPT', 'TYPESCRIPT', 'C'].map(run));
    await Promise.all(['JAVA', 'GO'].map(run));
    await run('CPP');

    // The first answer that others agree with is the expected one
    const votes = [];
    for(const problem of problems) {
        problem.jobs = jobs.filter(job => job.problem === problem);
        problem.testCases.forEach((test, i) => {
            const voters = problem.jobs.filter(({ language, outputs }) => ['CPP', 'JAVA', 'PYTHON'].includes(language) && runs(outputs[i]));
            test.candidates = [...new Set(voters.map(({ outputs }) => verify.normalize(outputs[i].slice(1))))].slice(0, 6);
            for(const expected of test.candidates) for(const job of problem.jobs) if(runs(job.outputs[i])) votes.push({ test, expected, job, item: [problem.checker, test.input, expected, job.outputs[i].slice(1)] });
        });
    }
    areRight(votes.map(({ item }) => item)).forEach((right, i) => { votes[i].right = right; });
    const byTest = Map.groupBy(votes, ({ test }) => test);
    for(const problem of problems) {
        for(const test of problem.testCases) {
            const support = expected => (byTest.get(test) ?? []).filter(vote => vote.expected === expected && vote.right).map(({ job }) => job);
            const best = test.candidates.map(expected => ({ expected, jobs: support(expected) })).sort((a, b) => b.jobs.length - a.jobs.length)[0];
            test.output = best?.expected;
            test.passed = new Set(best?.jobs);
        }
    }
    return problems;
}

const MOST_TEXT = 300000; // of one test, because the database has all tests of a problem in one document
const VOTERS = ['CPP', 'JAVA', 'PYTHON', 'GO']; // numbers of JavaScript aren't exact

/**
 * Drops tests about which solutions disagree, and problems with too many of those. Nobody looked at these inputs, so
 * this is stricter than for specs.js: one solution that passes the examples and disagrees is enough.
 */
async function checkAuto(problems, withDetails) {
    const bad = {};
    const good = problems.filter(problem => {
        const refuse = reason => {
            (bad[reason] ??= []).push(problem.slug);
            for(const job of withDetails ? problem.jobs : []) {
                const at = problem.testCases.findIndex((test, i) => !test.passed.has(job) && job.outputs[i] !== undefined);
                if(at !== -1) console.log(`${problem.slug}: ${job.language} ${job.name} fails ${JSON.stringify([problem.testCases[at].input.slice(0, 100), problem.testCases[at].output?.slice(0, 60), job.outputs[at].slice(0, 160)])}`);
            }
        };
        if(problem.jobs.length === 0) return refuse('nobody published a solution');
        const samples = problem.testCases.filter(({ isSample }) => isSample);
        if(findWrongExamples([problem]).length > 0) return refuse('an example has another output');
        const trusted = problem.jobs.filter(job => VOTERS.includes(job.language) && !problem.spec.broken?.includes(job.name) && samples.every(test => test.passed.has(job)));
        // Our simple ones only see small tests. Where a fast one agrees on those, it is right about the large ones, too
        const slow = trusted.find(({ isSlow }) => isSlow);
        const hasPair = slow && trusted.some(({ isSlow }) => !isSlow);
        if(!hasPair && new Set(trusted.map(({ language }) => language)).size < (problem.spec.enough ?? 3)) return refuse('too few solutions pass the examples');
        const hidden = problem.testCases.map((test, i) => [test, i]).filter(([test]) => !test.isSample);
        // Being too slow is no disagreement, but then the test is too hard for that language
        const isGood = ([test, i]) => trusted.every(job => test.passed.has(job) || (job.isSlow && !runs(job.outputs[i])));
        const kept = hidden.filter(isGood).filter(([{ input, output }]) => input.length + output.length <= MOST_TEXT);
        const disputed = hidden.filter(([test, i]) => trusted.some(job => !test.passed.has(job) && runs(job.outputs[i])));
        if(disputed.length > hidden.length * 0.1) return refuse('solutions disagree');
        if(kept.length < Math.min(8, hidden.length)) return refuse('too few good tests');
        const isBoolean = ['true', 'false'].includes(kept[0][0].output);
        if(hasPair && new Set(kept.filter(([test]) => test.passed.has(slow)).map(([test]) => test.output)).size < (problem.spec.fewAnswers ? 1 : isBoolean ? 2 : 4)) return refuse('the simple solution has seen too few tests');
        problem.isProven = hasPair;
        // With few answers, guessing the most common one mustn't get far
        const counts = Object.values(Object.groupBy(kept, ([test]) => test.output)).map(({ length }) => length);
        if(problem.spec.onlyAnswer ? counts.length < 1 : counts.length < 2 || (counts.length < 4 && !isBoolean && !problem.spec.fewAnswers && Math.max(...counts) > kept.length * 0.7)) return refuse('the tests have the same answers');
        if(problem.statement.own) {
            // The examples of LeetCode stay out of these
            const length = samples.reduce((sum, { input }) => sum + input.length, 0) / samples.length;
            problem.samples = paid.pickExamples(kept.map(([test]) => test), length).map(test => Object.assign(test, { isSample: true }));
            problem.testCases = [...problem.samples, ...pickTests(kept.map(([test]) => test).filter(({ isSample }) => !isSample), 25)];
            return true;
        }
        const picked = pickTests(kept.map(([test]) => test), 25);
        problem.testCases = [...samples, ...picked];
        return true;
    });
    await checkOthers(good);
    if(withDetails) report(good);
    return { good, bad };
}

/** Where a language has no solution, its driver has to read and write the values of the tests. Only for methods with an ordinary one. */
async function checkOthers(problems) {
    const known = new Map(problems.filter(({ spec }) => spec.method && !/ (void|count)$/.test(spec.method)).map(problem => {
        const { name, params, returns } = parseMethod(problem.spec.method);
        const echoes = ({ input, output, values }) => {
            const read = (type, value) => [type, toStdin(value, type), toStdout(value)];
            const answer = ['string', 'char'].includes(returns) ? output : numbers(parseLiteral(output));
            const all = [...params.map(({ type }, i) => read(type, values[i])), ...(hasType(answer, returns) ? [read(returns, answer)] : [])];
            // Some print a small double as 1e-05, which is right for the judge, but not for this check
            return all.filter(([type, , text]) => type !== 'double' || Math.abs(Number(text)) >= 0.001);
        };
        return [problem.slug, { ...problem, signature: { name, params, returns }, testCases: problem.testCases.map(test => ({ input: test.input, echoes: echoes(test) })) }];
    }));
    await checkClasses(problems.filter(({ spec }) => spec.className));
    for(const language of LANGUAGES) {
        const without = problems.filter(({ slug, jobs, testCases }) => known.has(slug) && !jobs.some(job => job.language === language && testCases.every(test => test.passed.has(job))));
        if(without.length === 0) continue;
        const checked = await verify.checkDrivers(language, without.map(({ slug }) => known.get(slug)));
        for(const problem of without) if(checked.has(problem.slug)) (problem.checked ??= []).push(language);
    }
}

/** The same for classes, whose drivers get a simple class instead. */
async function checkClasses(problems) {
    await Promise.all(LANGUAGES.filter(language => language !== 'CPP').map(async language => {
        const without = problems.filter(problem => !languagesOf(problem).includes(language)).map(problem => ({ problem, simple: simpleClass(language, problem.spec) }));
        const results = without.length === 0 ? {} : await verify.runAll(language, without.map(({ problem, simple }) => {
            // The arguments of the constructor are those of an example
            const { values } = problem.testCases[0];
            const { types } = toCode(problem.spec);
            const input = [...values.slice(0, -1).map((value, i) => toStdin(value, types[i])), simple.calls.length, ...simple.calls].join('\n');
            return verify.toJob(problem.slug, problem.codeStubs.find(stub => stub.language === language), simple.code, [input]);
        }));
        for(const { problem, simple } of without) {
            const output = results[problem.slug]?.[0] ?? '';
            if(output.trim() === `=${simple.output}`) (problem.checked ??= []).push(language);
            else console.log(`${problem.slug}: the driver of ${language} fails: ${output.slice(0, 300)} instead of ${simple.output}`);
        }
    }));
}

/** The examples have to say the same as LeetCode does. Some of them only have words. */
function findWrongExamples(problems) {
    const known = problems.flatMap(({ checker, spec, testCases }) => testCases.filter(({ expected }) => expected !== undefined && !/^(Intersected|No inter|tail|no cycle)/.test(expected)).map(test => ({ checker, spec, test })));
    const agrees = areRight(known.map(({ checker, spec, test }) => {
        let expected = test.expected.trim();
        if(/^".*"$/.test(expected)) expected = expected.slice(1, -1);
        try {
            if(expected.startsWith('[') && !expected.includes('#')) expected = toStdout(spec.special === 'copyRandomList' ? withoutNull(parseLiteral(expected)) : parseLiteral(expected));
        } catch { /* compares the text */ }
        return [checker, test.input, expected, test.output ?? ''];
    }));
    return known.filter((_, i) => !agrees[i]).map(({ test }) => test);
}

/** Prints what is wrong with the problems of specs.js. */
function report(problems) {
    const remarks = findWrongExamples(problems.filter(({ statement }) => !statement?.own)).map(test => `Example: ${JSON.stringify([test.input.slice(0, 60), test.expected.slice(0, 80), test.output?.slice(0, 80)])}`);
    for(const { slug, jobs, testCases, ...problem } of problems) {
        for(const job of jobs) {
            const failed = testCases.findIndex(test => !test.passed.has(job));
            if(failed !== -1) remarks.push(`${slug}: ${job.language} ${job.name} fails ${JSON.stringify([testCases[failed].input.slice(0, 60).replace(/\n/g, '|'), testCases[failed].output?.slice(0, 60), job.outputOf.get(testCases[failed])?.slice(0, 160)])}`);
        }
        const languages = languagesOf({ jobs, testCases, ...problem });
        if(languages.length < LANGUAGES.length) remarks.push(`${slug} is only right in ${languages.join(', ')}`);
        const alone = testCases.filter(({ passed }) => passed.size < 2).length;
        if(alone > 0) remarks.push(`${slug}: ${alone} tests have only one solution`);
    }
    console.log(remarks.join('\n'));
    console.log(`${problems.length} problems, ${problems.reduce((sum, { testCases }) => sum + testCases.length, 0)} tests, ${remarks.length} remarks`);
}

const languagesOf = ({ jobs, testCases, checked = [] }) =>
    LANGUAGES.filter(language => checked.includes(language) || jobs.some(job => job.language === language && testCases.every(test => test.passed.has(job))));

function save(outputFile, problems) {
    const kept = problems.map(problem => {
        const { spec, statement, samples, checked, jobs, codeStubs, testCases, isProven, ...rest } = problem; // eslint-disable-line no-unused-vars
        const languages = languagesOf(problem);
        return {
            ...rest, description: describe(spec, statement, samples), codeStubs: codeStubs.filter(({ language }) => languages.includes(language)),
            testCases: testCases.filter(({ passed }) => passed.size > (isProven ? 0 : 1)).map(({ input, output, isSample }) => ({ input, output, isSample }))
        };
    });
    const slugs = new Set(kept.map(({ slug }) => slug));
    const others = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, 'utf8')).filter(({ slug }) => !slugs.has(slug)) : [];
    fs.writeFileSync(outputFile, JSON.stringify([...others, ...kept].sort((a, b) => a.number - b.number), null, 1));
}

module.exports = { areRight, prepareAuto };

if(require.main === module) {
    main(process.argv.slice(2)).catch(error => {
        console.error(error);
        process.exit(1);
    });
}
