// Every language a problem can be converted to. The keys are the names used in the
// problem model. README.md explains how to add one.
//
// datasetKey         the language's name in the dataset's code_snippets
// addPlaceholder     marks where to write code in the dataset's stub
// driver             (signature, sortOutput) => { startSnippet, endSnippet }. startSnippet has what a
//                    solution can use, endSnippet reads the arguments and prints the answer.
//                    literals.js describes both formats, signature.js the types
// required           true: problems that fail in this language are left out
//                    false: they only lose their stub in this language
// solutionExtension  of the reference solutions used by verify.js
// prepareSolution    optional: adds what those solutions expect to be built in
// image, runner      what verify.js runs them with, in this many containers (shards)
module.exports = {
    CPP: require('./cpp'),
    JAVA: require('./java'),
    PYTHON: require('./python')
};
