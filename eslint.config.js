const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    { ignores: ['data/', 'scripts/leetcode/classics/solutions/', 'learn/projects/'] },
    js.configs.recommended,
    {
        languageOptions: { sourceType: 'commonjs', globals: globals.node },
        // Express and Fastify pass parameters that a handler doesn't always need
        rules: { 'no-unused-vars': ['error', { args: 'none' }] }
    }
];
