const test = require('node:test');
const assert = require('node:assert');

const ProblemService = require('./problem.service');

const service = new ProblemService({ getProblem: async () => ({ authorId: 'author' }) });
const user = (id, ...permissions) => ({ id, permissions });

test('setters change their own problems, admins change all of them', async () => {
    await service.checkCanUpdate(user('author', 'problem:update:own'), 'p');
    await service.checkCanUpdate(user('admin', 'problem:update:any'), 'p');
    for(const refused of [user('other', 'problem:update:own'), user('author')]) {
        await assert.rejects(service.checkCanUpdate(refused, 'p'), { statusCode: 403 });
    }
});

test('a problem from before there were authors belongs to nobody', async () => {
    const old = new ProblemService({ getProblem: async () => ({}) });
    await assert.rejects(old.checkCanUpdate(user(undefined, 'problem:update:own'), 'p'), { statusCode: 403 });
});

test('the author comes from the token, not from the request', async () => {
    let created;
    const creating = new ProblemService({ createProblem: async data => { created = data; } });
    await creating.createProblem({ title: 'T', description: 'd', authorId: 'someone else' }, 'me');
    assert.strictEqual(created.authorId, 'me');
    await assert.rejects(creating.createProblem({}, 'me'), { statusCode: 400 });
});
