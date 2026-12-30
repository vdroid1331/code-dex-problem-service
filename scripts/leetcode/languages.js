// Every language that problems of the dataset are converted to, on top of what src/drivers does.
// README.md explains how to add one.
//
// datasetKey         the language's name in the dataset's code_snippets. Without one, src/drivers makes the stub
// addPlaceholder     marks where to write code in the dataset's stub
// required           problems without a right solution in this language are left out
// canVote            whether a test is dropped if a solution in this language disagrees. Numbers in
//                    JavaScript aren't exact, so its solutions can be wrong where others are right
// solutionExtension  of the known solutions used by verify.js
// prepareSolution    optional: adds what those solutions expect to be built in
// echo               optional: how a method returns its argument `value`, by the depth of the list
// image, runner      what verify.js runs them with, in this many containers (shards)
const { drivers } = require('../../src/drivers');

/** Puts a comment in the empty method of a stub, for languages with braces. */
const braceStub = stub => stub.replace(/\{\s*\n\s*\}(?=\s*\};?$)/, '{\n        // Write your code here\n    }');

// LeetCode has this class built in
const PAIR = `class Pair<K, V> {
    private final K key;
    private final V value;
    Pair(K key, V value) { this.key = key; this.value = value; }
    K getKey() { return key; }
    V getValue() { return value; }
    @Override public int hashCode() { return Objects.hash(key, value); }
    @Override public boolean equals(Object other) {
        return other instanceof Pair<?, ?> pair && Objects.equals(key, pair.key) && Objects.equals(value, pair.value);
    }
}`;

const withPair = code => /\bnew Pair</.test(code) && !/\b(class|record) Pair\b/.test(code) ? `${PAIR}\n${code}` : code;

// LeetCode has a part of lodash built in
const LODASH = `const _ = {
    sortedIndex: (items, value) => { let i = 0, j = items.length; while (i < j) { const middle = (i + j) >> 1; if (items[middle] < value) i = middle + 1; else j = middle; } return i; },
    sortedLastIndex: (items, value) => { let i = 0, j = items.length; while (i < j) { const middle = (i + j) >> 1; if (items[middle] <= value) i = middle + 1; else j = middle; } return i; },
};`;
const withLibraries = code => /\b_\.sorted/.test(code) ? `${LODASH}\n${code}` : code;

const node = language => ({ image: 'node:24.24.0-slim', runner: ['node', '--no-warnings', '--stack-size=6000', '/runners/runner.js', language], shards: 2 });

module.exports = {
    CPP: {
        ...drivers.CPP,
        datasetKey: 'cpp',
        addPlaceholder: braceStub,
        required: true,
        canVote: true,
        solutionExtension: 'cpp',
        image: 'gcc:14',
        runner: ['python3', '/runners/runner.py', 'CPP', '6'],
        shards: 1
    },
    JAVA: {
        ...drivers.JAVA,
        datasetKey: 'java',
        addPlaceholder: braceStub,
        required: true,
        canVote: true,
        solutionExtension: 'java',
        prepareSolution: code => withPair(code.replace(/^public (?=class )/gm, '')), // only Main may be public
        image: 'eclipse-temurin:21-jdk',
        runner: ['java', '-Xmx1g', '-XX:+UseSerialGC', '/runners/Runner.java'],
        shards: 2
    },
    PYTHON: {
        ...drivers.PYTHON,
        datasetKey: 'python3',
        addPlaceholder: stub => `${stub}\n        # Write your code here\n        pass`,
        required: true,
        canVote: true,
        solutionExtension: 'py',
        prepareSolution: code => `from string import ascii_lowercase, ascii_uppercase\n${code}`,
        image: 'python:3.12-slim',
        runner: ['python3', '/runners/runner.py', 'PYTHON', '2'],
        shards: 1
    },
    JAVASCRIPT: { ...drivers.JAVASCRIPT, solutionExtension: 'js', prepareSolution: withLibraries, ...node('JAVASCRIPT') },
    TYPESCRIPT: { ...drivers.TYPESCRIPT, solutionExtension: 'ts', prepareSolution: withLibraries, ...node('TYPESCRIPT') },
    C: {
        ...drivers.C,
        canVote: true,
        solutionExtension: 'c',
        echo: ['return value;', '*returnSize = valueSize; return value;', '*returnSize = valueSize; *returnColumnSizes = valueColSize; return value;'],
        image: 'gcc:14',
        runner: ['python3', '/runners/runner.py', 'C', '4'],
        shards: 1
    },
    GO: {
        ...drivers.GO,
        canVote: true,
        solutionExtension: 'go',
        image: 'gcc:14', // for its Python. Go comes from the image that the evaluator builds
        needsGo: true,
        runner: ['python3', '/runners/runner.py', 'GO', '4'],
        shards: 1
    }
};
