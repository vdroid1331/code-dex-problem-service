const uses = (signature, type) => JSON.stringify([signature.returns, signature.params]).includes(`"${type}"`);

const lines = (...parts) => parts.filter(Boolean).join('\n');

/** What a missing node is written as. Of an answer that is a list of linked lists or trees, it is an empty one. */
const emptyNode = ({ returns }) => /Node/.test(JSON.stringify(returns)) ? '[]' : 'null';

/** In languages with braces. */
const PLACEHOLDER = '// Write your code here';

module.exports = { emptyNode, lines, PLACEHOLDER, uses };
