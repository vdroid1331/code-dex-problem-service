const { createHash } = require('crypto');

/** Random numbers that are always the same for the same text: mulberry32, started with a hash. */
function createRandom(seed) {
    let state = createHash('sha256').update(seed).digest().readUInt32LE(0);
    const next = () => {
        state = (state + 0x6D2B79F5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    /** A whole number from min to max. With a step, min, min + step and so on. */
    const int = (min, max, step = 1) => min + step * Math.floor(next() * (Math.floor((max - min) / step) + 1));
    const pick = list => list[int(0, list.length - 1)];
    const shuffle = list => {
        const items = [...list];
        for(let i = items.length - 1; i > 0; i--) {
            const j = int(0, i);
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
    };
    const sample = (list, count) => shuffle(list).slice(0, count);
    /** Tries again until `fits` likes what `make` makes. */
    const until = (make, fits) => {
        for(let i = 0; i < 5000; i++) {
            const made = make();
            if(fits(made)) return made;
        }
        throw new Error('Nothing fits');
    };
    return { int, pick, shuffle, sample, until };
}

module.exports = createRandom;
