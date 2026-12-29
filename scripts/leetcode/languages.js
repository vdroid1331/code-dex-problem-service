// Every language a problem of the dataset can be converted to, on top of what src/drivers does.
// README.md explains how to add one.
//
// datasetKey         the language's name in the dataset's code_snippets
// addPlaceholder     marks where to write code in the dataset's stub
// required           true: problems that fail in this language are left out
//                    false: they only lose their stub in this language
// solutionExtension  of the reference solutions used by verify.js
// prepareSolution    optional: adds what those solutions expect to be built in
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

module.exports = {
    CPP: {
        ...drivers.CPP,
        datasetKey: 'cpp',
        addPlaceholder: braceStub,
        required: true,
        solutionExtension: 'cpp',
        image: 'gcc:14',
        runner: ['python3', '/runners/runner.py', 'CPP', '5'],
        shards: 1
    },
    JAVA: {
        ...drivers.JAVA,
        datasetKey: 'java',
        addPlaceholder: braceStub,
        required: true,
        solutionExtension: 'java',
        prepareSolution: code => /\bnew Pair</.test(code) && !/\b(class|record) Pair\b/.test(code) ? `${PAIR}\n${code}` : code,
        image: 'eclipse-temurin:21-jdk',
        runner: ['java', '-Xmx1g', '-XX:+UseSerialGC', '/runners/Runner.java'],
        shards: 2
    },
    PYTHON: {
        ...drivers.PYTHON,
        datasetKey: 'python3',
        addPlaceholder: stub => `${stub}\n        # Write your code here\n        pass`,
        required: true,
        solutionExtension: 'py',
        prepareSolution: code => `from string import ascii_lowercase, ascii_uppercase\n${code}`,
        image: 'python:3.12-slim',
        runner: ['python3', '/runners/runner.py', 'PYTHON', '2'],
        shards: 1
    }
};
