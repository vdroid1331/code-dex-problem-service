const { THREAD } = require('codedex-shared/contracts');

const { Comment, Post, Vote } = require('../models');

const MODELS = { post: Post, comment: Comment };
const HOUR_MS = 3600 * 1000;
const EXCERPT_FROM = 600;
// All but the text, which can be long
const LISTED = {
    ...Object.fromEntries(Object.keys(Post.schema.paths).filter(path => path !== 'body').map(path => [path, 1])),
    start: { $substrCP: ['$body', 0, EXCERPT_FROM] }
};

const voteId = (userId, targetId) => `${userId}:${targetId}`;

/** Posts, comments and votes. `type` is "post" or "comment". */
class DiscussionRepository {

    get(type, id) {
        return MODELS[type].findById(id).lean();
    }

    /** Of the text of posts, only the `start`. */
    async list(type, filter, sort, { skip, limit }) {
        const model = MODELS[type];
        const [items, total] = await Promise.all([
            model.find(filter).select(type === 'post' ? LISTED : {}).sort(sort).skip(skip).limit(limit).lean(),
            model.countDocuments(filter)
        ]);
        return { items, total };
    }

    countInLastHour(type, authorId) {
        return MODELS[type].countDocuments({ authorId, createdAt: { $gt: new Date(Date.now() - HOUR_MS) } });
    }

    async createPost(post) {
        return (await Post.create(post)).toObject();
    }

    /** The post in which a user shows a project. */
    findShown(authorId, slug) {
        return Post.findOne({ authorId, 'project.slug': slug }).select('_id').lean();
    }

    /** What the comments below a problem belong to. Made when it is asked for the first time. */
    async getThread(problemId, title) {
        const find = () => Post.findOneAndUpdate(
            { _id: problemId, kind: THREAD },
            { $set: { title }, $setOnInsert: { problemId, body: '', authorId: '', authorName: '' } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        ).lean();
        try {
            return await find();
        } catch(error) {
            if(error.code !== 11000) throw error;
            return find(); // two at once: the other one was first
        }
    }

    /** The companies in these posts, those with the most first. */
    async listCompanies(filter, { skip, limit }) {
        const [{ items, count }] = await Post.aggregate([
            { $match: filter },
            { $sort: { _id: 1 } },
            { $group: { _id: '$job.companyKey', name: { $first: '$job.company' }, count: { $sum: 1 } } },
            { $facet: {
                items: [{ $sort: { count: -1, _id: 1 } }, { $skip: skip }, { $limit: limit }, { $project: { _id: 0 } }],
                count: [{ $count: 'total' }]
            } }
        ]);
        return { items, total: count[0]?.total ?? 0 };
    }

    update(type, id, changes) {
        return MODELS[type].findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after', runValidators: true }).lean();
    }

    async deletePost(id) {
        await Post.deleteOne({ _id: id });
        await Promise.all([Comment.deleteMany({ postId: id }), Vote.deleteMany({ postId: id })]);
    }

    /** Returns null if what it answers is gone by now. */
    async createComment({ parentId = null, ...comment }) {
        if(parentId && !await Comment.findOneAndUpdate({ _id: parentId, isDeleted: false }, { $inc: { replyCount: 1 } })) return null;
        if(!await Post.findByIdAndUpdate(comment.postId, { $inc: { commentCount: 1 }, $set: { activeAt: new Date() } })) return null;
        return (await Comment.create({ ...comment, parentId })).toObject();
    }

    /** One with replies stays, without its text and author. */
    async deleteComment({ _id, postId, parentId }) {
        const { deletedCount } = await Comment.deleteOne({ _id, replyCount: 0 });
        if(deletedCount === 0) {
            const { modifiedCount } = await Comment.updateOne({ _id, isDeleted: false }, { isDeleted: true, body: '', authorId: '', authorName: '' });
            if(modifiedCount === 0) return; // already done
        }
        await Post.updateOne({ _id: postId }, { $inc: { commentCount: -1 } });
        if(parentId) {
            await Comment.updateOne({ _id: parentId }, { $inc: { replyCount: -1 } });
            await Comment.deleteOne({ _id: parentId, isDeleted: true, replyCount: 0 });
        }
    }

    /** Returns the new score. */
    async vote(type, target, userId, value) {
        const before = await this.#saveVote(voteId(userId, target._id), target.postId ?? target._id, value);
        const changed = await MODELS[type].findByIdAndUpdate(target._id, { $inc: { score: value - (before?.value ?? 0) } }, { returnDocument: 'after' }).lean();
        return changed?.score ?? 0;
    }

    /** Returns the vote from before, so that the score only changes by the difference. */
    async #saveVote(id, postId, value) {
        if(value === 0) return Vote.findByIdAndDelete(id).lean();
        const save = () => Vote.findByIdAndUpdate(id, { postId, value }, { upsert: true, returnDocument: 'before', runValidators: true }).lean();
        try {
            return await save();
        } catch(error) {
            if(error.code !== 11000) throw error;
            return save(); // two clicks at once: the other one was first
        }
    }

    /** The user's votes on these, by their ids. */
    async getVotes(userId, targetIds) {
        const votes = await Vote.find({ _id: { $in: targetIds.map(id => voteId(userId, id)) } }).lean();
        return new Map(votes.map(({ _id, value }) => [_id.slice(_id.lastIndexOf(':') + 1), value]));
    }
}

module.exports = DiscussionRepository;
