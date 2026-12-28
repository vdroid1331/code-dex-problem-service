const uses = (signature, type) => JSON.stringify([signature.returns, signature.params]).includes(`"${type}"`);

const lines = (...parts) => parts.filter(Boolean).join('\n');

/** Puts a comment in the empty method of a stub, for languages with braces. */
const braceStub = stub => stub.replace(/\{\s*\n\s*\}(?=\s*\};?$)/, '{\n        // Write your code here\n    }');

module.exports = { uses, lines, braceStub };
