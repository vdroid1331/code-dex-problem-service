/** What the same tags add, at most. Texts say what a problem is about, and tags how it is solved. README.md says how this was chosen. */
const TAG_BONUS = 0.05;
/** By how many standard deviations a text has to be closer than the average one. */
const MIN_DEVIATION = 1;

/** How many of all their tags two problems share, from 0 to 1. */
function shareOf(a, b) {
    const shared = [...a].filter(tag => b.has(tag)).length;
    return shared === 0 ? 0 : shared / (a.size + b.size - shared);
}

/** All vectors have the length 1, so this is the cosine of the angle between them. */
function dot(a, b) {
    let sum = 0;
    for(let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
}

/**
 * The ids of the most similar problems, the best first. Takes [{ id, tags, model, vector }], where some have no
 * vector yet, or none has one if there is no AI. Then, only problems with the same tags count.
 */
function similarTo(id, problems, count) {
    const own = problems.find(problem => problem.id === id) ?? { tags: new Set() };
    const others = problems.filter(problem => problem.id !== id).map(problem => ({ ...problem, share: shareOf(own.tags, problem.tags) }));

    const near = own.vector ? others.filter(({ model }) => model === own.model).map(other => ({ ...other, closeness: dot(own.vector, other.vector) })) : [];
    const mean = near.reduce((sum, { closeness }) => sum + closeness, 0) / near.length;
    const deviation = Math.sqrt(near.reduce((sum, { closeness }) => sum + (closeness - mean) ** 2, 0) / near.length);
    // Every model has other numbers for "close", so this compares with the other problems. Without it,
    // a small collection would call anything similar
    const byText = near.filter(({ closeness }) => closeness > mean + MIN_DEVIATION * deviation)
        .map(({ id, closeness, share }) => ({ id, score: closeness + TAG_BONUS * share }));
    if(byText.length > 0) return best(byText, count);
    return best(others.filter(({ share }) => share > 0).map(({ id, share }) => ({ id, score: share })), count);
}

const best = (scored, count) => scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, count).map(({ id }) => id);

module.exports = { similarTo };
