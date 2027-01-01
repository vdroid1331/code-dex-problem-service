const { checkerSchema, DIFFICULTIES, LANGUAGES, limitsSchema, PROBLEM_KINDS, PROBLEM_STATUSES, questionSchema, signatureSchema } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

// Mongoose's own `required` refuses empty text, which is a valid input or answer
const requiredText = (field) => function() {
    return typeof this[field] !== 'string';
};

// These are described in codedex-shared, because the evaluator reads them too
const matches = (schema) => ({
    validator: value => schema.safeParse(value).success,
    message: ({ path, value }) => `Invalid ${path}: ${schema.safeParse(value).error.issues.map(issue => issue.message).join(', ')}`
});

const problemSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title cannot be empty']
    },
    // What users answer with. Without one, it is code
    kind: { type: String, enum: PROBLEM_KINDS },
    // For all kinds but code, with the right answer. See utils/question.js for what users get to see of it
    question: { type: mongoose.Schema.Types.Mixed, validate: matches(questionSchema) },
    // The one on LeetCode. Our samples start at 10001, our questions without code at 13001, and problems from the admin panel at 20001
    number: { type: Number, min: 1, validate: { validator: Number.isInteger, message: 'The number has to be whole' } },
    // The title as it would look in a URL. Problems from before this field have none.
    slug: {
        type: String,
        match: /^(?!(companies|ping|tags)$)[a-z0-9]+(-[a-z0-9]+)*$/ // those are routes
    },
    // The user who added it. Sample and imported problems have none
    authorId: String,
    tags: [String],
    // Who asks it in interviews
    companies: [String],
    description: {
        type: String,
        required: [true, 'Description cannot be empty']
    },
    difficulty: {
        type: String,
        enum: DIFFICULTIES,
        required: [true, 'Difficulty cannot be empty'],
        default: 'easy'
    },
    testCases: [
        {
            input: {
                type: String,
                required: requiredText('input')
            },
            output: {
                type: String,
                required: requiredText('output')
            },
            // Only sample tests are shown to users
            isSample: {
                type: Boolean,
                default: false
            }
        }
    ],
    // How outputs are compared, for example { type: 'float', tolerance: 1e-6 }. Without one, as text
    checker: {
        type: mongoose.Schema.Types.Mixed,
        validate: matches(checkerSchema)
    },
    // { timeMs, memoryMb }. Without them, the evaluator's own limits apply
    limits: {
        type: mongoose.Schema.Types.Mixed,
        validate: matches(limitsSchema)
    },
    // Of the method that users write, as { name, params, returns, sortAnswer }. src/drivers makes the
    // code below from it. Problems with code that was written by hand have none
    signature: {
        type: mongoose.Schema.Types.Mixed,
        validate: matches(signatureSchema)
    },
    codeStubs: [
        {
            language: {
                type: String,
                enum: LANGUAGES,
                required: true
            },
            startSnippet: {
                type: String,
            },
            endSnippet: {
                type: String,
            },
            userSnippet: {
                type: String,
            }
        }
    ],
    // Of a question without code, this gives the answer away, so users only see it after their own
    editorial: {
        type: String
    },
    // Of code: what a good design has, and tests can't see. Users tick it themselves
    checklist: { type: [String], default: undefined },
    // Reference solutions. Never for users
    solutions: [{ _id: false, language: { type: String, enum: LANGUAGES, required: true }, code: { type: String, required: true } }],
    status: {
        type: String,
        enum: PROBLEM_STATUSES,
        default: 'draft'
    },
    // Numbers of versions, see problemVersion.model.js. Problems that were added by a script get
    // them when they are first opened in the panel. The fields above are those of the published
    // version, or for a draft, some of the latest
    latestVersion: Number,
    publishedVersion: Number
}, { timestamps: true });

problemSchema.index({ slug: 1 }, { unique: true, sparse: true });
problemSchema.index({ number: 1 }, { unique: true, sparse: true });
// For the list of all problems, in both orders
problemSchema.index({ status: 1, number: 1, _id: 1 });
problemSchema.index({ status: 1, title: 1, _id: 1 });
problemSchema.index({ status: 1, updatedAt: -1 });
problemSchema.index({ authorId: 1, updatedAt: -1 });
problemSchema.index({ tags: 1 });
problemSchema.index({ companies: 1 });
problemSchema.index({ difficulty: 1 });

const Problem = mongoose.model('Problem', problemSchema);

module.exports = Problem;

/**
 * 
 * [{input: '5', output: '10'}, {input: '2', output: '20'}]
 * 
 * 
 * 5
 * 2 3 4 5 6
 * 8
 * 
 * 1 3
 * 
 */