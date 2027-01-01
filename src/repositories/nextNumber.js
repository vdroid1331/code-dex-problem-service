const { Problem } = require('../models');

const DUPLICATE_KEY = 11000; // MongoDB's code for breaking a unique index

/** Of problems from the admin panel. LeetCode's and those of our samples are lower. */
const FIRST_NUMBER = 20001;

/** Calls `save` with the next free number, and again if somebody else took it in the meantime. */
async function withNextNumber(save, attempts = 5) {
    const last = await Problem.findOne({ number: { $gte: FIRST_NUMBER } }).sort({ number: -1 }).select('number').lean();
    try {
        return await save(last ? last.number + 1 : FIRST_NUMBER);
    } catch(error) {
        if(error.code !== DUPLICATE_KEY || !error.keyPattern?.number || attempts === 1) throw error;
        return withNextNumber(save, attempts - 1);
    }
}

module.exports = { DUPLICATE_KEY, withNextNumber };
