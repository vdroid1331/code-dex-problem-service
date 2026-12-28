const { DIFFICULTIES, LANGUAGES } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

// Mongoose's own `required` refuses empty text, which is a valid input or answer
const requiredText = (field) => function() {
    return typeof this[field] !== 'string';
};

const problemSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title cannot be empty']
    },
    // The title as it would look in a URL. Problems from before this field have none.
    slug: {
        type: String,
        match: /^(?!(tags|ping)$)[a-z0-9]+(-[a-z0-9]+)*$/ // /problems/tags and /ping are routes
    },
    tags: [String],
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
    editorial: {
        type: String
    }
});

problemSchema.index({ slug: 1 }, { unique: true, sparse: true });
problemSchema.index({ tags: 1 });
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