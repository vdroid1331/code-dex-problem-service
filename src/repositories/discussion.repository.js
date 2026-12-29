const { Comment, Post, Vote } = require('../models');

const MODELS = { post: Post, comment: Comment };
const HOUR_MS = 3600 * 1000;

const voteId = (userId, targetId) => `${userId}:${targetId}`;

/** Posts, comments and votes. `type` is "post" or "comment". */
class DiscussionRepository {

    get(type, id) {
        return MODELS[type].findById(id).lean();
    }

    /** Without the text of posts, which can be long. */
    async list(type, filter, sort, { skip, limit }) {
        const model = MODELS[type];
        const [items, total] = await Promise.all([
            model.find(filter).select(type === 'post' ? '-body' : '').sort(sort).skip(skip).limit(limit).lean(),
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
