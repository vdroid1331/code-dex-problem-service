const mongoose = require('mongoose');

/** The tests of one or more versions. The id is made from the tests, so the same ones are only kept once. */
const testSetSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    tests: { type: [mongoose.Schema.Types.Mixed], required: true }
});

module.exports = mongoose.model('TestSet', testSetSchema);
