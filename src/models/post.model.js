const { INTERVIEW_RESULTS, LANGUAGES, PAY_CURRENCIES, POST_KINDS, POST_TOPICS, THREAD } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    company: { type: String, required: true },
    // In small letters, to find it
    companyKey: { type: String, required: true },
    role: { type: String, required: true },
    location: String,
    experience: Number,
    result: { type: String, enum: INTERVIEW_RESULTS },
    pay: { type: new mongoose.Schema({ currency: { type: String, enum: PAY_CURRENCIES }, base: Number, bonus: Number, stock: Number }, { _id: false }), default: undefined }
}, { _id: false });

/** What a user wrote about a problem, or in general. The thread of a problem has the problem's id, and no author. */
const postSchema = new mongoose.Schema({
    kind: { type: String, enum: [...POST_KINDS, THREAD], required: true },
    // Of general posts. Those from before version 1.16 have none
    topic: { type: String, enum: POST_TOPICS },
    problemId: mongoose.Schema.Types.ObjectId,
    title: { type: String, required: true },
    body: { type: String, required: true },
    language: { type: String, enum: LANGUAGES },
    tags: [String],
    job: jobSchema,
    // Only in posts that show one
    project: { type: new mongoose.Schema({ slug: String, title: String, kind: String, repoUrl: String, demoUrl: String }, { _id: false }), default: undefined },
    isAnonymous: { type: Boolean, default: false },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    score: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    // By a moderator
    isHidden: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    editedAt: Date,
    activeAt: { type: Date, default: Date.now }
});
postSchema.index({ isHidden: 1, activeAt: -1 });
postSchema.index({ isHidden: 1, createdAt: -1 });
postSchema.index({ isHidden: 1, score: -1 });
postSchema.index({ topic: 1, activeAt: -1 });
postSchema.index({ tags: 1, activeAt: -1 });
postSchema.index({ 'job.companyKey': 1, activeAt: -1 });
// Each user shows a project once
postSchema.index({ 'project.slug': 1, authorId: 1 }, { unique: true, partialFilterExpression: { 'project.slug': { $exists: true } } });
postSchema.index({ problemId: 1, activeAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
