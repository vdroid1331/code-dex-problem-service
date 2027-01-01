// Study plans with the rounds of an interview loop, and two that mix all kinds of rounds. They take problems from the other plans.
const { toPlanTitle } = require('../../src/services/loop.service');

/** Of a plan that a round names alone, and of one that shares a round with others */
const PER_PLAN = { alone: 12, shared: 8 };

/** Takes from each section in turn, so that a few problems show most topics. Each problem is taken once. */
class Source {
    constructor(plans) {
        this.plans = new Map(plans.map(plan => [plan.title, plan]));
        this.used = new Set();
    }

    get(title) {
        const plan = this.plans.get(title);
        if(!plan) throw new Error(`There is no plan "${title}"`);
        return plan;
    }

    /** How many a round can have if the plan has to be enough for all rounds that name it. */
    share(title, rounds) {
        return Math.ceil(this.get(title).items.length / rounds.filter(({ plans }) => plans.some(plan => plan.title === title)).length);
    }

    take(title, count, name) {
        const plan = this.get(title);
        const sections = [...Map.groupBy(plan.items, ({ section }) => section).values()].filter(items => !name || items[0].section === name);
        const taken = [];
        for(let i = 0; taken.length < count && sections.some(items => i < items.length); i++) {
            for(const items of sections) {
                const slug = items[i]?.slug;
                if(!slug || this.used.has(slug) || taken.length === count) continue;
                this.used.add(slug);
                taken.push(slug);
            }
        }
        return taken;
    }
}

const toItems = (section, slugs) => slugs.map(slug => ({ slug, section }));

function toPlan({ title, role, company, sources, rounds }, plans) {
    const source = new Source(plans);
    const about = company
        ? `Problems for each round of ${title}, as candidates have reported them. ${company} doesn't publish its rounds as a list, so yours can differ. From: ${sources.map(({ title }) => title).join('; ')}.`
        : `Problems for each round of the loop "${title}"${role ? ', which are the usual ones for this role' : ''}.`;
    return {
        title: toPlanTitle(title), description: `${about} When you are ready, go through the rounds with a clock under "Interview loops".`,
        items: rounds.flatMap(round => toItems(round.title, round.plans.flatMap(({ title, section }) =>
            source.take(title, Math.min(round.plans.length > 1 ? PER_PLAN.shared : PER_PLAN.alone, source.share(title, rounds)), section))))
    };
}

/** Every day has code and basics, and one of the other rounds. */
function make30Days(plans) {
    const source = new Source(plans);
    const others = [['Low-Level Design', 1], ['Aptitude for Placement Tests', 4], ['System Design', 1], ['What Does It Print?', 4], ['Behavioral and HR Interviews', 2], ['SQL 50', 2], ['Logical Reasoning', 4]];
    const days = Array.from({ length: 30 }, (_, i) => toItems(`Day ${i + 1}`, [
        ...source.take('LeetCode 75', 2), ...source.take('CS Basics for Interviews', 2), ...source.take(...others[i % others.length])
    ]));
    return {
        title: 'All Rounds in 30 Days', items: days.flat(),
        description: 'Code and CS basics every day, and with them one of the other rounds in turn: low-level design, aptitude, system design, the output of code, HR, SQL and logic. About two hours a day.'
    };
}

function makeSeason(plans) {
    const source = new Source(plans);
    const weeks = [
        ['Week 1: aptitude and easy code', ['Aptitude for Placement Tests', 15], ['Programming Skills', 10]],
        ['Week 2: logic and arrays', ['Logical Reasoning', 15], ['LeetCode 75', 10]],
        ['Week 3: words, and what code prints', ['Verbal Ability', 15], ['What Does It Print?', 15], ['LeetCode 75', 6]],
        ['Week 4: operating systems, networks and classes', ['CS Basics for Interviews', 25], ['LeetCode 75', 8]],
        ['Week 5: databases and SQL', ['SQL 50', 15], ['LeetCode 75', 8]],
        ['Week 6: tests like the real ones', ['Word Problems', 10], ['Data Interpretation', 8], ['LeetCode 75', 10]],
        ['Week 7: designs and your projects', ['Low-Level Design', 6], ['System Design', 3], ['CS Interview Questions', 12]],
        ['Week 8: talk about yourself', ['Behavioral and HR Interviews', 16], ['LeetCode 75', 6]]
    ];
    return {
        title: 'Placement Season', items: weeks.flatMap(([section, ...parts]) => toItems(section, parts.flatMap(part => source.take(...part)))),
        description: 'Eight weeks before companies come to your college, in the order in which they test: aptitude first, then code and CS basics, and people last. Afterwards, try the loop "Campus Placement".'
    };
}

const makeLoopPlans = (loops, plans) => [make30Days(plans), makeSeason(plans), ...loops.map(loop => toPlan(loop, plans))];

module.exports = { makeLoopPlans };
