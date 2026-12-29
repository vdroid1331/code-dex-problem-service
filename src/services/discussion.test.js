// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const mongoose = require('mongoose');

const { Comment, Post, Problem, ReportCase, Vote, Warning } = require('../models');
const { DiscussionRepository, ModerationRepository, ProblemRepository } = require('../repositories');
const DiscussionService = require('./discussion.service');
const ModerationService = require('./moderation.service');
const ProblemService = require('./problem.service');

const url = process.env.TEST_DB_URL;

const ANN = { id: 'ann', username: 'ann', permissions: [] };
const BOB = { id: 'bob', username: 'bob', permissions: [] };
const CAT = { id: 'cat', username: 'cat', permissions: [] };
const MODERATOR = { id: 'mod', username: 'mod', permissions: ['discussion:moderate'] };

test('discussions and moderation', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let ids, entries, auditFails, told;
    const notify = (userId, { kind, action, by }) => told.push([userId, kind, action ?? by].join(' '));
    const fetchProgress = async userId => ({ solved: userId === 'ann' ? [ids[0]] : [], attempted: [] });
    const discussionRepository = new DiscussionRepository();
    const service = new DiscussionService({ discussionRepository, fetchProgress, notify, problemService: new ProblemService(new ProblemRepository(), fetchProgress) });
    const moderation = new ModerationService({
        moderationRepository: new ModerationRepository(), discussionRepository, discussionService: service, notify,
        audit: async ({ actorId, action }) => {
            if(auditFails) throw new Error('no audit log');
            entries.push(`${actorId} ${action}`);
        }
    });
    const write = (user, fields = {}) => service.createPost(user, { kind: 'general', title: 'Hello', body: 'Text', ...fields });
    const comment = (user, post, body, parentId) => service.createComment(user, post.id, { body, parentId });
    const titles = async (user, query = {}) => (await service.listPosts(user, query)).posts.map(({ title }) => title);
    const bodies = async (user, post, query = {}) => (await service.listComments(user, post.id, query)).comments.map(({ body }) => body);

    t.before(() => mongoose.connect(url, { dbName: 'codedex_discussion_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([Comment, Post, Problem, ReportCase, Vote, Warning].map(model => model.init().then(() => model.syncIndexes())));
        const problem = (title, status) => ({ title, slug: title.toLowerCase(), description: 'd', difficulty: 'easy', status, testCases: [], codeStubs: [] });
        ids = (await Problem.create([problem('One', 'published'), problem('Two', 'published'), problem('Draft', 'draft')])).map(({ id }) => id);
        [entries, auditFails, told] = [[], false, []];
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('posts can be filtered, sorted and paged', async () => {
        await write(ANN, { title: 'First' });
        const solution = await write(ANN, { title: 'Fast (map)', kind: 'solution', problemId: ids[0], language: 'CPP' });
        const question = await write(BOB, { title: 'Why?', kind: 'question', problemId: ids[0], language: 'CPP' });
        assert.deepStrictEqual([solution.language, question.language, solution.problem.title, solution.myVote], ['CPP', undefined, 'One', 0]);
        await assert.rejects(write(BOB, { kind: 'solution', problemId: ids[0] }), { statusCode: 403 }, 'not solved yet');
        await assert.rejects(write(ANN, { kind: 'question', problemId: ids[2] }), { statusCode: 404 }, 'a draft');

        await service.vote(BOB, 'post', solution.id, { value: 1 });
        await comment(BOB, (await service.listPosts(undefined, { search: 'first' })).posts[0], 'Up again');
        assert.deepStrictEqual(await titles(undefined), ['First', 'Why?', 'Fast (map)']);
        assert.deepStrictEqual(await titles(undefined, { sort: 'new' }), ['Why?', 'Fast (map)', 'First']);
        assert.deepStrictEqual((await titles(undefined, { sort: 'top' }))[0], 'Fast (map)');
        assert.deepStrictEqual(await titles(undefined, { problemId: ids[0], kind: 'solution' }), ['Fast (map)']);
        assert.deepStrictEqual(await titles(undefined, { search: '(MAP' }), ['Fast (map)']);
        assert.deepStrictEqual(await titles(undefined, { author: 'bob' }), ['Why?']);
        const { posts, pagination } = await service.listPosts(undefined, { page: '2', limit: '2' });
        assert.deepStrictEqual([posts.length, pagination.total, pagination.totalPages, posts[0].body], [1, 3, 2, undefined]);
        for(const query of [{ sort: 'x' }, { kind: 'x' }, { problemId: { $ne: 'x' } }, { author: ['x'] }]) await assert.rejects(service.listPosts(undefined, query), { statusCode: 400 });
    });

    await t.test('topics, tags and companies narrow the list down', async () => {
        const job = { company: 'Acme  Corp', role: 'SDE', location: 'Pune' };
        const interview = await write(ANN, { title: 'Two rounds', topic: 'interview', job: { ...job, result: 'offer' }, body: '# Round 1\n\nThey asked **graphs**.', tags: ['graphs'] });
        await write(BOB, { title: 'My offer', topic: 'compensation', job: { ...job, company: 'acme corp', pay: { currency: 'INR', base: 2e6, bonus: 0, stock: 5e5 } } });
        await write(BOB, { title: 'Hooli', topic: 'interview', job: { ...job, company: 'Hooli' } });
        await write(CAT, { title: 'Hello' });
        await Post.create({ kind: 'general', title: 'From before', body: 'x', authorId: 'cat', authorName: 'cat' });
        await write(ANN, { title: 'Fast', kind: 'solution', problemId: ids[0], language: 'CPP', tags: ['graphs', 'dp'] });

        assert.deepStrictEqual([interview.topic, interview.job], ['interview', { ...job, result: 'offer' }]);
        const sorted = async query => (await titles(undefined, query)).sort();
        assert.deepStrictEqual(await sorted({ topic: 'interview' }), ['Hooli', 'Two rounds']);
        assert.deepStrictEqual(await sorted({ topic: 'general' }), ['From before', 'Hello']);
        assert.deepStrictEqual(await sorted({ company: 'ACME corp' }), ['My offer', 'Two rounds']);
        assert.deepStrictEqual(await sorted({ search: 'hool' }), ['Hooli']);
        assert.deepStrictEqual(await sorted({ tag: 'Graphs' }), ['Fast', 'Two rounds']);
        assert.deepStrictEqual([await sorted({ language: 'CPP' }), await sorted({ language: 'JAVA' })], [['Fast'], []]);
        await assert.rejects(service.listPosts(undefined, { topic: 'x' }), { statusCode: 400 });
        assert.strictEqual((await service.listPosts(undefined, { tag: 'graphs', topic: 'interview' })).posts[0].excerpt, 'Round 1 They asked graphs.');
        const { companies, pagination } = await service.listCompanies({ limit: '1' });
        assert.deepStrictEqual([companies, pagination.total], [[{ name: 'Acme  Corp', count: 2 }], 2]);
        assert.deepStrictEqual((await service.listCompanies({ topic: 'compensation' })).companies, [{ name: 'acme corp', count: 1 }]);

        await assert.rejects(service.savePost(ANN, interview.id, { title: 'x', body: 'x', tags: [] }), { statusCode: 400 }, 'without the job');
        const saved = await service.savePost(ANN, interview.id, { title: 'x', body: 'x', tags: ['dp'], job: { company: 'Initech', role: 'SDE' } });
        assert.deepStrictEqual([saved.job, saved.tags], [{ company: 'Initech', role: 'SDE' }, ['dp']]);
        assert.deepStrictEqual(await titles(undefined, { company: 'initech' }), ['x']);
    });

    await t.test('nobody can find out who wrote an anonymous post', async () => {
        const post = await write(ANN, { isAnonymous: true });
        for(const user of [undefined, BOB, MODERATOR]) {
            const seen = await service.getPost(user, post.id);
            assert.deepStrictEqual([seen.authorId, seen.authorName, seen.isAnonymous], ['', 'Anonymous', true]);
            assert.deepStrictEqual(await titles(user, { author: 'ann' }), []);
        }
        assert.strictEqual(post.authorId, 'ann');
        assert.deepStrictEqual(await titles(ANN, { author: 'ann' }), ['Hello']);
        await assert.rejects(service.vote(ANN, 'post', post.id, { value: 1 }), { statusCode: 403 });
        await comment(BOB, post, 'Hi');
        assert.deepStrictEqual(told, ['ann comment bob']);
    });

    await t.test('every problem has one thread for comments', async () => {
        const threads = await Promise.all(Array.from({ length: 5 }, () => service.getThread(undefined, ids[0])));
        assert.deepStrictEqual([await Post.countDocuments(), threads[0].kind, threads[0].problem.title], [1, 'thread', 'One']);
        for(const id of [ids[2], 'nothing']) await assert.rejects(service.getThread(ANN, id), { statusCode: 404 });
        const thread = threads[0];
        const first = await comment(ANN, thread, 'A hint');
        await comment(BOB, thread, 'Thanks', first.id);
        assert.deepStrictEqual([(await service.getThread(ANN, ids[0])).commentCount, told], [2, ['ann reply bob']]);
        assert.deepStrictEqual([await titles(ANN), await titles(ANN, { problemId: ids[0] })], [[], []]);
        await assert.rejects(service.vote(ANN, 'post', thread.id, { value: 1 }), { statusCode: 404 });
        await assert.rejects(moderation.report(ANN, 'post', thread.id, { reason: 'spam', text: '' }), { statusCode: 404 });
        await assert.rejects(moderation.setHidden(MODERATOR, 'post', thread.id, { isHidden: true }), { statusCode: 404 });
        await assert.rejects(service.deletePost(ANN, thread.id), { statusCode: 403 });
        await service.vote(BOB, 'comment', first.id, { value: 1 });
        await moderation.report(BOB, 'comment', first.id, { reason: 'spoiler', text: '' });
    });

    await t.test('only the author changes a post, and deletes it with everything below', async () => {
        const post = await write(ANN);
        await assert.rejects(service.savePost(BOB, post.id, { title: 'Mine', body: 'x' }), { statusCode: 403 });
        await assert.rejects(service.deletePost(MODERATOR, post.id), { statusCode: 403 });
        const saved = await service.savePost(ANN, post.id, { title: 'Better', body: 'More' });
        assert.deepStrictEqual([saved.title, saved.body, Boolean(saved.editedAt)], ['Better', 'More', true]);
        const { id } = await comment(BOB, post, 'Nice');
        await service.vote(ANN, 'comment', id, { value: 1 });
        await service.vote(BOB, 'post', post.id, { value: 1 });
        await service.deletePost(ANN, post.id);
        assert.deepStrictEqual([await Post.countDocuments(), await Comment.countDocuments(), await Vote.countDocuments()], [0, 0, 0]);
        await assert.rejects(service.getPost(ANN, post.id), { statusCode: 404 });
        for(const id of ['nothing', 'valid-number']) await assert.rejects(service.getPost(ANN, id), { statusCode: 404 });
    });

    await t.test('each user has one vote, also when they click fast', async () => {
        const post = await write(ANN);
        const vote = (user, value) => service.vote(user, 'post', post.id, { value });
        await assert.rejects(vote(ANN, 1), { statusCode: 403 });
        await Promise.all(Array.from({ length: 10 }, () => vote(BOB, 1)));
        assert.deepStrictEqual(await vote(CAT, 1), { score: 2, myVote: 1 });
        assert.deepStrictEqual(await vote(BOB, -1), { score: 0, myVote: -1 });
        await Promise.all([vote(BOB, 0), vote(BOB, 0)]);
        const [seenByCat, seenByGuest] = [await service.getPost(CAT, post.id), await service.getPost(undefined, post.id)];
        assert.deepStrictEqual([seenByCat.score, seenByCat.myVote, seenByGuest.myVote], [1, 1, undefined]);
    });

    await t.test('replies stay together, also when what they answer is deleted', async () => {
        const post = await write(ANN);
        const first = await comment(BOB, post, 'First');
        const second = await comment(CAT, post, 'Second');
        const reply = await comment(ANN, post, 'Reply', first.id);
        const deeper = await comment(CAT, post, 'Deeper', reply.id);
        assert.strictEqual(deeper.parentId, first.id);
        await service.vote(BOB, 'comment', second.id, { value: 1 });
        assert.deepStrictEqual([await bodies(ANN, post), await bodies(ANN, post, { sort: 'new' })], [['Second', 'First'], ['Second', 'First']]);
        const replies = await service.listReplies(undefined, first.id, { limit: '1' });
        assert.deepStrictEqual([replies.comments[0].body, replies.pagination.total], ['Reply', 2]);
        await assert.rejects(comment(ANN, await write(ANN), 'Wrong post', first.id), { statusCode: 404 });

        await assert.rejects(service.deleteComment(ANN, first.id), { statusCode: 403 });
        await service.deleteComment(BOB, first.id);
        const { comments } = await service.listComments(undefined, post.id, {});
        const left = comments.find(({ id }) => id === first.id);
        assert.deepStrictEqual([left.isDeleted, left.body, left.authorName, left.replyCount], [true, '', '', 2]);
        await assert.rejects(comment(ANN, post, 'Too late', first.id), { statusCode: 404 });
        assert.strictEqual((await service.getPost(ANN, post.id)).commentCount, 3);

        await Promise.all([service.deleteComment(ANN, reply.id), service.deleteComment(CAT, deeper.id)]);
        assert.deepStrictEqual([await bodies(ANN, post), (await service.getPost(ANN, post.id)).commentCount], [['Second'], 1]);
        assert.strictEqual((await service.saveComment(CAT, second.id, { body: 'Changed' })).body, 'Changed');
    });

    await t.test('nobody can flood the site', async () => {
        for(let i = 0; i < 10; i++) await write(ANN);
        await assert.rejects(write(ANN), { statusCode: 429 });
        await write(BOB);
    });

    await t.test('a report keeps the text, and a moderator hides it with a warning', async () => {
        const post = await write(ANN, { title: 'Bad', body: 'Buy this' });
        const report = (user, reason = 'spam') => moderation.report(user, 'post', post.id, { reason, text: '' });
        await assert.rejects(report(ANN), { statusCode: 403 });
        const results = await Promise.allSettled([report(BOB), report(BOB), report(CAT, 'other')]);
        assert.strictEqual(results.filter(({ status }) => status === 'fulfilled').length, 2);
        await assert.rejects(report(BOB), { statusCode: 409 });
        await service.savePost(ANN, post.id, { title: 'Good', body: 'Nothing' });

        await assert.rejects(moderation.listReports(BOB, {}), { statusCode: 403 });
        const { cases, pagination } = await moderation.listReports(MODERATOR, {});
        assert.deepStrictEqual([pagination.total, cases[0].count, cases[0].title, cases[0].body, cases[0].reporterIds], [1, 2, 'Bad', 'Buy this', undefined]);

        const decide = user => moderation.decide(user, post.id, { decision: 'hide', warning: 'No ads, please' });
        await assert.rejects(decide(BOB), { statusCode: 403 });
        auditFails = true;
        await assert.rejects(decide(MODERATOR));
        assert.strictEqual((await service.getPost(undefined, post.id)).isHidden, false);
        auditFails = false;
        await decide(MODERATOR);
        await assert.rejects(decide(MODERATOR), { statusCode: 409 });
        assert.deepStrictEqual(entries, ['mod post.hide']);

        for(const user of [undefined, BOB]) await assert.rejects(service.getPost(user, post.id), { statusCode: 404 });
        await assert.rejects(service.listComments(BOB, post.id, {}), { statusCode: 404 });
        assert.deepStrictEqual([await titles(BOB), await titles(MODERATOR), await titles(ANN, { author: 'ann' })], [[], [], ['Good']]);
        assert.strictEqual((await service.getPost(ANN, post.id)).isHidden, true);

        const { warnings } = await moderation.listWarnings(ANN, {});
        assert.deepStrictEqual(warnings.map(({ text, about }) => [text, about]), [['No ads, please', 'Bad']]);
        await assert.rejects(moderation.markWarningSeen(BOB, warnings[0].id), { statusCode: 404 });
        await moderation.markWarningSeen(ANN, warnings[0].id);
        assert.strictEqual((await moderation.listWarnings(ANN, {})).pagination.total, 0);

        await moderation.setHidden(MODERATOR, 'post', post.id, { isHidden: false });
        assert.strictEqual((await service.getPost(BOB, post.id)).title, 'Good');
        assert.strictEqual((await moderation.listReports(MODERATOR, { status: 'closed' })).cases[0].decidedBy, 'mod');
    });

    await t.test('a hidden comment has no text, and a dismissed one can be reported by others', async () => {
        const post = await write(ANN);
        const { id } = await comment(BOB, post, 'Rude');
        await moderation.report(ANN, 'comment', id, { reason: 'abuse', text: 'Look' });
        await moderation.decide(MODERATOR, id, { decision: 'dismiss', warning: '' });
        await assert.rejects(moderation.report(ANN, 'comment', id, { reason: 'abuse', text: '' }), { statusCode: 409 });
        await moderation.report(CAT, 'comment', id, { reason: 'abuse', text: '' });
        const [reopened] = (await moderation.listReports(MODERATOR, {})).cases;
        assert.deepStrictEqual([reopened.count, reopened.decision, reopened.postId, reopened.type], [1, undefined, post.id, 'comment']);

        await moderation.setHidden(MODERATOR, 'comment', id, { isHidden: true });
        assert.deepStrictEqual([await bodies(CAT, post), await bodies(BOB, post), await bodies(MODERATOR, post)], [[''], ['Rude'], ['Rude']]);
        await assert.rejects(service.vote(CAT, 'comment', id, { value: -1 }), { statusCode: 404 });
        await service.deleteComment(BOB, id);
        await moderation.decide(MODERATOR, id, { decision: 'hide', warning: '' });
        assert.deepStrictEqual(entries, ['mod report.dismiss', 'mod comment.hide', 'mod comment.hide']);

        const own = await comment(MODERATOR, post, 'Mine');
        await moderation.report(ANN, 'comment', own.id, { reason: 'other', text: '' });
        await assert.rejects(moderation.decide(MODERATOR, own.id, { decision: 'dismiss', warning: '' }), { statusCode: 403 });
        await assert.rejects(moderation.setHidden(ANN, 'comment', own.id, { isHidden: true }), { statusCode: 403 });
    });

    await t.test('users are told about answers, and what moderators do', async () => {
        const post = await write(ANN);
        const first = await comment(BOB, post, 'One');
        await comment(ANN, post, 'My own');
        await comment(CAT, post, 'A reply', first.id);
        await comment(BOB, post, 'To myself', first.id);
        assert.deepStrictEqual(told, ['ann comment bob', 'bob reply cat']);

        told = [];
        await moderation.setHidden(MODERATOR, 'comment', first.id, { isHidden: true });
        await moderation.setHidden(MODERATOR, 'comment', first.id, { isHidden: true });
        await moderation.setHidden(MODERATOR, 'comment', first.id, { isHidden: false });
        assert.deepStrictEqual(told, ['bob moderation hidden', 'bob moderation shown']);

        told = [];
        await moderation.report(CAT, 'post', post.id, { reason: 'spam', text: '' });
        await moderation.decide(MODERATOR, post.id, { decision: 'dismiss', warning: '' });
        await moderation.report(BOB, 'post', post.id, { reason: 'spam', text: '' });
        await moderation.decide(MODERATOR, post.id, { decision: 'dismiss', warning: 'Be kind' });
        await moderation.report(CAT, 'comment', first.id, { reason: 'spam', text: '' });
        await moderation.decide(MODERATOR, first.id, { decision: 'hide', warning: 'Stop' });
        assert.deepStrictEqual(told, ['ann moderation warned', 'bob moderation hidden']);

        told = [];
        const second = await comment(CAT, post, 'Two');
        await moderation.setHidden(MODERATOR, 'post', post.id, { isHidden: true });
        await comment(MODERATOR, post, 'Only ann can read this', second.id);
        assert.deepStrictEqual(told, ['ann comment cat', 'ann moderation hidden']);
    });
});
