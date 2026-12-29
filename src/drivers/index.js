// Writes the code around a solution, and what users start with, from the signature of the method.
// Each language has two functions:
//
// stub    (signature) => what users start with
// driver  (signature, sortOutput) => { startSnippet, endSnippet }. startSnippet has what a solution
//         can use, endSnippet reads the arguments and prints the answer. README.md describes both
//         formats, signature.js the types
const { METHOD_LANGUAGES, signatureSchema } = require('codedex-shared/contracts');

const { toGeneratorProgram } = require('./generator');
const { JAVASCRIPT, TYPESCRIPT } = require('./javascript');
const { fromTypeName, parseSignature, toTypeName } = require('./signature');

const drivers = { CPP: require('./cpp'), JAVA: require('./java'), PYTHON: require('./python'), JAVASCRIPT, TYPESCRIPT, C: require('./c'), GO: require('./go') };

/** What users start with in SQL. There is no code around a query. */
const SQL_STUB = '-- Write your query here\n';

/** For every language that has methods. The signature is one of codedex-shared. */
function generateCode({ name, params, returns, sortAnswer }) {
    const signature = { name, returns: fromTypeName(returns), params: params.map(({ name, type }) => ({ name, type: fromTypeName(type) })) };
    return METHOD_LANGUAGES.map(language => {
        const { stub, driver } = drivers[language];
        const { startSnippet, endSnippet } = driver(signature, sortAnswer);
        return { language, startSnippet, userSnippet: stub(signature), endSnippet };
    });
}

/** Of a problem from before signatures were saved, if its code was generated. Other code can read its input in any way. */
function findSignature(codeStubs = []) {
    const [cpp, java] = ['CPP', 'JAVA'].map(language => codeStubs.find(stub => stub.language === language));
    if(!cpp?.endSnippet?.includes('namespace driver {') || !java) return undefined;
    try {
        const { name, params, returns } = parseSignature(cpp.userSnippet, java.userSnippet);
        return signatureSchema.safeParse({
            name, returns: toTypeName(returns), params: params.map(({ name, type }) => ({ name, type: toTypeName(type) })),
            sortAnswer: cpp.endSnippet.includes('// any order is accepted')
        }).data; // none, if the dataset has types or names that we don't
    } catch {
        return undefined; // somebody changed the method
    }
}

module.exports = { SQL_STUB, drivers, findSignature, generateCode, toGeneratorProgram };
