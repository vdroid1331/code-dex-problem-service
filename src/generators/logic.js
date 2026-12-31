// Series, codes, directions, orders, and puzzles that a program has checked to have only one solution
const { generator, NAMES, number, options, permutations, range, sum } = require('./write');

const q = generator('Aptitude');
const [SERIES, CODES, PLACES, PUZZLES, LOGIC] = ['Series', 'Codes', 'Directions', 'Puzzles', 'Logic'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shift = (text, by) => [...text].map((c, i) => LETTERS[(LETTERS.indexOf(c) + (typeof by === 'function' ? by(i) : by) + 260) % 26]).join('');
const WORDS = ['TRAIN', 'HOUSE', 'PLANT', 'STONE', 'CLOUD', 'BREAD', 'TIGER', 'RIVER', 'MUSIC', 'CHAIR', 'LIGHT', 'WATER', 'PAPER', 'GRAPE', 'NIGHT'];
const COMPASS = ['north', 'east', 'south', 'west'];
const steps = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const listed = items => `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/**
 * Takes clues until only one order fits, and leaves out those that aren't needed.
 * @param clues [{ text, fits(order) }]
 */
function findClues(all, clues) {
    const fitting = chosen => all.filter(order => chosen.every(({ fits }) => fits(order)));
    if(fitting(clues).length !== 1) return null;
    const needed = clues.reduce((kept, clue) => { const without = kept.filter(other => other !== clue); return fitting(without).length === 1 ? without : kept; }, clues);
    return { clues: needed.map(({ text }) => text), isOnly: () => fitting(needed).length === 1 };
}

module.exports = [
    q('A Series of Differences', 'easy', SERIES, r => {
        const [start, first, more] = [r.int(1, 20), r.int(2, 9), r.int(1, 5)], items = [start];
        for(let i = 0; i < 6; i++) items.push(items[i] + first + i * more);
        return number(`Which number comes next?\n\n${items.slice(0, 6).join(', ')}, …`, items[6], '',
            `The differences are ${range(0, 4).map(i => first + i * more).join(', ')}. Each is ${more} larger than the one before, so the next is ${first + 5 * more}: ${items[5]} + ${first + 5 * more} = ${items[6]}.`,
            () => start + 6 * first + more * 15);
    }),
    q('Two Series in One', 'medium', SERIES, r => {
        const [a, b, x, y] = r.until(() => [r.int(2, 30), r.int(2, 30), r.int(2, 9), r.pick([-3, -2, 2, 3, 4, 5])], ([a, b, x, y]) => a !== b && x !== y && b + 4 * y > 0);
        const items = range(0, 8).map(i => i % 2 === 0 ? a + x * i / 2 : b + y * (i - 1) / 2);
        return number(`Which number comes next?\n\n${items.slice(0, 7).join(', ')}, …`, items[7], '',
            `Two series take turns. ${items.filter((_, i) => i % 2 === 0 && i < 7).join(', ')} goes in steps of ${x}, and ${items.filter((_, i) => i % 2 === 1 && i < 7).join(', ')} in steps of ${y}. It is the second one's turn: ${items[7]}.`, () => 2 * items[5] - items[3]);
    }),
    q('Times and Plus', 'medium', SERIES, r => {
        const [times, plus, start] = [r.int(2, 4), r.pick([-3, -2, -1, 1, 2, 3, 5]), r.int(4, 9)], items = [start];
        for(let i = 0; i < 5; i++) items.push(items[i] * times + plus);
        return number(`Which number comes next?\n\n${items.slice(0, 5).join(', ')}, …`, items[5], '',
            `Each number is ${times} times the one before, ${plus < 0 ? 'minus' : 'plus'} ${Math.abs(plus)}: ${items[4]} · ${times} ${plus < 0 ? '−' : '+'} ${Math.abs(plus)} = ${items[5]}.`,
            () => { const factor = (items[3] - items[2]) / (items[2] - items[1]); return items[4] + (items[4] - items[3]) * factor; });
    }),
    q('One That Does Not Fit', 'easy', SERIES, r => {
        const [name, fits] = r.pick([['are squares', n => Number.isInteger(Math.sqrt(n))], ['are cubes', n => Number.isInteger(Math.round(Math.cbrt(n) * 1e9) / 1e9)], ['are prime', n => n > 1 && range(2, Math.floor(Math.sqrt(n))).every(d => n % d !== 0)],
            ['can be divided by 7', n => n % 7 === 0], ['can be divided by 9', n => n % 9 === 0]]);
        const all = range(10, 999), good = all.filter(fits), bad = all.filter(n => !fits(n));
        // Dividing by 2, 3 or 5 may not single out one of the three that do fit
        const [right, ...chosen] = r.until(() => [r.pick(bad), ...r.sample(good, 3)], list => [2, 3, 5].every(d => [true, false].every(want => { const group = list.filter(n => (n % d === 0) === want); return group.length !== 1 || group[0] === list[0]; })));
        return options('Three of these numbers have something in common.\n\nWhich one doesn\'t fit?', right, chosen, `${listed(chosen)} ${name}. ${right} doesn't.`.replace(/are (squares|cubes|prime)\. (\d+) doesn't/, "are $1. $2 isn't"), () => chosen.every(fits) && !fits(right));
    }),
    q('Letters That Jump', 'easy', SERIES, r => {
        const [a, b, x, y] = [r.int(0, 25), r.int(0, 25), r.int(1, 5), r.pick([-4, -3, -2, -1, 1, 2, 3, 4])], pair = i => shift('A', a + x * i) + shift('A', b + y * i);
        return options(`What comes next?\n\n${range(0, 3).map(pair).join(', ')}, …`, pair(4), [shift(pair(4), i => i), shift(pair(4), i => 1 - i), shift(pair(4), i => -i), shift(pair(4), 1), pair(5)],
            `The first letters go ${x} forward each time, the second ones ${Math.abs(y)} ${y > 0 ? 'forward' : 'back'}. After Z comes A. So it is ${pair(4)}.`, () => shift(pair(3), i => i === 0 ? x : y) === pair(4));
    }),

    q('A Secret Word', 'easy', CODES, r => {
        const by = r.pick([-4, -3, -2, 2, 3, 4, 5]), [known, asked] = r.sample(WORDS, 2), right = shift(asked, by);
        return options(`In a code, ${known} is written as ${shift(known, by)}.\n\nHow is ${asked} written?`, right, [shift(asked, by + 1), shift(asked, by - 1), shift(asked, -by), [...right].reverse().join('')],
            `Each letter moves ${Math.abs(by)} places ${by > 0 ? 'forward' : 'back'} in the alphabet, and after Z comes A: ${asked} becomes ${right}.`, () => shift(right, -by) === asked);
    }),
    q('A Growing Code', 'medium', CODES, r => {
        const [known, asked] = r.sample(WORDS, 2), sign = r.pick([1, -1]), code = word => shift(word, i => sign * (i + 1));
        return options(`In a code, ${known} is written as ${code(known)}.\n\nHow is ${asked} written?`, code(asked), [shift(asked, sign), shift(asked, i => sign * i), shift(asked, i => -sign * (i + 1)), shift(asked, i => sign * (5 - i))],
            `The first letter moves 1 place ${sign > 0 ? 'forward' : 'back'}, the second 2, and so on: ${asked} becomes ${code(asked)}.`, () => shift(code(asked), i => -sign * (i + 1)) === asked);
    }),
    q('Words as Numbers', 'easy', CODES, r => {
        const [known, asked] = r.sample(WORDS, 2), extra = r.int(0, 3), code = word => sum([...word].map(c => LETTERS.indexOf(c) + 1 + extra));
        return number(`In a code, every letter stands for a number, A for ${1 + extra}, B for ${2 + extra} and so on. A word is the sum of its letters, so ${known} is ${code(known)}.\n\nWhich number is ${asked}?`, code(asked), '',
            `${[...asked].map(c => `${c} = ${LETTERS.indexOf(c) + 1 + extra}`).join(', ')}. The sum is ${code(asked)}.`, () => { let all = 0; for(let i = 0; i < asked.length; i++) all += asked.charCodeAt(i) - 64 + extra; return all; });
    }),
    q('Signs That Swap', 'easy', CODES, r => {
        const signs = ['+', '−', '·', '/'], means = r.until(() => r.shuffle(signs), list => list.every((s, i) => s !== signs[i]));
        const run = (a, op, b) => op === '+' ? a + b : op === '−' ? a - b : op === '·' ? a * b : a / b;
        const strong = op => op === '·' || op === '/';
        const calculate = ([a, b, c, d], [x, y, z]) => { const nums = [a, b, c, d], ops = [x, y, z]; for(const test of [strong, () => true]) for(let i = 0; i < ops.length;) if(test(ops[i])) { nums.splice(i, 2, run(nums[i], ops[i], nums[i + 1])); ops.splice(i, 1); } else i++; return nums[0]; };
        const [nums, ops] = r.until(() => [[r.int(2, 30), r.int(2, 9), r.int(2, 9), r.int(1, 20)], r.sample(signs, 3)], ([n, o]) => { const x = calculate(n, o.map(s => means[signs.indexOf(s)])); return Number.isInteger(x) && x >= 0 && x !== calculate(n, o); });
        const real = ops.map(s => means[signs.indexOf(s)]), answer = calculate(nums, real), write = o => `${nums[0]} ${o[0]} ${nums[1]} ${o[1]} ${nums[2]} ${o[2]} ${nums[3]}`;
        return number(`In a strange country, ${signs.map((s, i) => `\`${s}\` means \`${means[i]}\``).join(', ')}. As here, \`·\` and \`/\` come first.\n\nWhat is \`${write(ops)}\` there?`, answer, '', `For us, that is \`${write(real)}\`, which is ${answer}.`,
            () => Function(`return ${write(real).replace(/·/g, '*').replace(/−/g, '-')}`)());
    }),

    q('How Far From Home', 'medium', PLACES, r => {
        const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]), first = r.int(0, 3), turn = r.pick([1, 3]), extra = r.int(2, 9), [x, y] = r.shuffle([a, b]);
        const way = [[first, x + extra], [(first + turn) % 4, y], [(first + 2) % 4, extra]];
        return number(`${r.pick(NAMES)} walks ${way[0][1]} km ${COMPASS[way[0][0]]}, then ${way[1][1]} km ${COMPASS[way[1][0]]}, and then ${way[2][1]} km ${COMPASS[way[2][0]]}.\n\nHow many kilometers is that from the start, in a straight line?`, c, 'km',
            `The last part goes back, so ${x} km ${COMPASS[first]} are left, and ${y} km ${COMPASS[way[1][0]]}. These are the sides of a right triangle: ${x}² + ${y}² = ${c}².`, () => Math.hypot(...[0, 1].map(axis => sum(way.map(([d, km]) => steps[d][axis] * km)))));
    }),
    q('Which Way Now', 'easy', PLACES, r => {
        const start = r.int(0, 3), turns = Array.from({ length: r.int(3, 5) }, () => r.pick([1, 3, 2])), end = (start + sum(turns)) % 4, words = { 1: 'right', 2: 'around', 3: 'left' };
        return { ...options(`${r.pick(NAMES)} looks ${COMPASS[start]}, and turns ${listed(turns.map(t => words[t]))}.\n\nWhich way is that in the end?`, COMPASS[end], COMPASS.filter(c => c !== COMPASS[end]),
            `Step by step: ${turns.reduce((all, t) => [...all, (all.at(-1) + t) % 4], [start]).map(d => COMPASS[d]).join(', ')}.`, () => { let [x, y] = steps[start]; for(const t of turns) for(let i = 0; i < t; i++) [x, y] = [y, -x]; return steps[end][0] === x + 0 && steps[end][1] === y + 0; }) };
    }),
    q('Places in a Row', 'easy', PLACES, r => {
        const left = r.int(5, 25), right = r.int(5, 25), all = left + right - 1, name = r.pick(NAMES);
        return number(`In a row of children, ${name} is the ${ordinal(left)} from the left and the ${ordinal(right)} from the right.\n\nHow many children are in the row?`, all, 'children',
            `${left} + ${right} counts ${name} twice: ${all}.`, () => (left - 1) + 1 + (right - 1));
    }),
    q('Between Two in a Row', 'medium', PLACES, r => {
        const [all, a, b] = r.until(() => [r.int(25, 60), r.int(3, 30), r.int(3, 30)], ([n, a, b]) => a <= n && b <= n && Math.abs(n - b + 1 - a) > 3), [x, y] = r.sample(NAMES, 2), place = all - b + 1;
        return number(`${all} people stand in a queue. ${x} is the ${ordinal(a)} from the front, and ${y} the ${ordinal(b)} from the back.\n\nHow many people are between them?`, Math.abs(place - a) - 1, 'people',
            `From the front, ${y} is number ${all} − ${b} + 1 = ${place}. Between ${a} and ${place} there are ${Math.abs(place - a) - 1}.`, () => range(1, all).filter(i => i > Math.min(a, place) && all - i + 1 !== b && i < Math.max(a, place)).length);
    }),
    q('A Clock in the Mirror', 'medium', 'Clocks', r => {
        const h = r.int(1, 11), m = r.int(1, 11) * 5, text = t => `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, '0')}`, seen = 720 - h * 60 - m;
        return options(`In a mirror, a clock with hands and no numbers seems to show ${text(h * 60 + m)}.\n\nWhat time is it?`, text(seen), [text((seen + 60) % 720), text((seen + 660) % 720), text((h * 60 + m + 360) % 720), text((seen + 30) % 720)],
            `A mirror swaps left and right, so both times together are 12 hours: 12:00 − ${text(h * 60 + m)} = ${text(seen)}.`, () => [seen % 720 / 2, seen % 60 * 6].every((angle, i) => (angle + [(h * 60 + m) / 2, m * 6][i]) % 360 === 0));
    }),

    q('Who Is the Tallest', 'easy', PUZZLES, r => {
        const people = r.sample(NAMES, 5), order = r.shuffle(people), at = (o, p) => o.indexOf(p);
        const clues = r.shuffle(range(0, 3).map(i => [order[i], order[i + 1]])).map(([a, b]) => r.pick([true, false]) ? `${a} is taller than ${b}.` : `${b} is shorter than ${a}.`);
        const place = r.int(1, 3), pairs = range(0, 3).map(i => [order[i], order[i + 1]]);
        return options(`${clues.join(' ')}\n\nWho is the ${['tallest', 'second tallest', 'third tallest', 'second shortest'][place]} of the five?`, order[place], order.filter((_, i) => i !== place),
            `From tall to short: ${order.join(', ')}.`, () => { const fits = permutations(people).filter(o => pairs.every(([a, b]) => at(o, a) < at(o, b))); return fits.length === 1 && fits[0][place] === order[place]; });
    }),
    q('Five in a Row', 'medium', PUZZLES, r => {
        const make = () => {
            const people = r.sample(NAMES, 5), order = r.shuffle(people), at = (o, p) => o.indexOf(p), clues = [];
            for(const [a, b] of r.sample(people.flatMap(a => people.filter(b => b !== a).map(b => [a, b])), 9)) {
                const gap = at(order, b) - at(order, a);
                if(gap === 1) clues.push({ text: `${a} sits directly to the left of ${b}.`, fits: o => at(o, b) - at(o, a) === 1 });
                else if(Math.abs(gap) === 2) clues.push({ text: `Exactly one person sits between ${a} and ${b}.`, fits: o => Math.abs(at(o, b) - at(o, a)) === 2 });
                else if(gap > 0) clues.push({ text: `${a} sits somewhere to the left of ${b}.`, fits: o => at(o, a) < at(o, b) });
                else clues.push({ text: `${a} doesn't sit next to ${b}.`, fits: o => Math.abs(at(o, b) - at(o, a)) !== 1 });
            }
            const end = r.pick(people);
            clues.push(at(order, end) % 4 === 0 ? { text: `${end} sits at one end.`, fits: o => at(o, end) % 4 === 0 } : { text: `${end} doesn't sit at an end.`, fits: o => at(o, end) % 4 !== 0 });
            return { order, people, found: findClues(permutations(people), clues.filter(({ fits }) => fits(order))) };
        };
        const { order, people, found } = r.until(make, ({ found }) => found && found.clues.length <= 5), place = r.int(0, 4);
        return options(`${listed(people)} sit in a row, and all look at you. Left and right are as you see them.\n\n${found.clues.map(text => `- ${text}`).join('\n')}\n\nWho sits ${['on the far left', 'second from the left', 'in the middle', 'second from the right', 'on the far right'][place]}?`, order[place], order.filter((_, i) => i !== place),
            `Only one order fits all of it. From left to right: ${order.join(', ')}.`, found.isOnly);
    }),
    q('One Meeting a Day', 'medium', PUZZLES, r => {
        const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const make = () => {
            const people = r.sample(NAMES, 5), order = r.shuffle(people), at = (o, p) => o.indexOf(p), clues = [];
            for(const [a, b] of r.sample(people.flatMap(a => people.filter(b => b !== a).map(b => [a, b])), 7)) {
                const gap = at(order, b) - at(order, a);
                if(gap === 1) clues.push({ text: `${b} comes the day after ${a}.`, fits: o => at(o, b) - at(o, a) === 1 });
                else if(gap > 1) clues.push({ text: `${a} comes at least two days before ${b}.`, fits: o => at(o, b) - at(o, a) > 1 });
            }
            for(const p of r.sample(people, 3)) { const day = r.until(() => r.int(0, 4), d => d !== at(order, p)); clues.push({ text: `${p} has no time on ${DAYS[day]}.`, fits: o => at(o, p) !== day }); }
            return { order, people, found: findClues(permutations(people), clues) };
        };
        const { order, people, found } = r.until(make, ({ found }) => found && found.clues.length <= 5 && found.clues.length >= 3), asked = r.int(0, 4);
        return { description: `You meet ${listed(people)} from Monday to Friday, one on each day.\n\n${found.clues.map(text => `- ${text}`).join('\n')}\n\nOn which day do you meet ${order[asked]}?`,
            question: { type: 'options', hasSeveral: false, isShuffled: false, options: DAYS.map((text, i) => ({ text, isRight: i === asked })) },
            editorial: `Only one plan fits all of it: ${order.map((p, i) => `${DAYS[i]} ${p}`).join(', ')}.`, proof: found.isOnly };
    }),
    q('Around a Round Table', 'hard', PUZZLES, r => {
        const make = () => {
            const people = r.sample(NAMES, 6), [first, ...rest] = people, order = [first, ...r.shuffle(rest)], at = (o, p) => o.indexOf(p), clues = [];
            for(const [a, b] of r.sample(people.flatMap(a => people.filter(b => b !== a).map(b => [a, b])), 10)) {
                const gap = (at(order, b) - at(order, a) + 6) % 6, is = d => o => (at(o, b) - at(o, a) + 6) % 6 === d;
                if(gap === 1) clues.push({ text: `${b} sits directly to the left of ${a}.`, fits: is(1) });
                else if(gap === 3) clues.push({ text: `${a} sits opposite ${b}.`, fits: is(3) });
                else if(gap === 2) clues.push({ text: `${b} is the second to the left of ${a}.`, fits: is(2) });
                else clues.push({ text: `${a} and ${b} ${gap === 5 ? 'sit' : "don't sit"} next to each other.`, fits: o => [1, 5].includes((at(o, b) - at(o, a) + 6) % 6) === (gap === 5) });
            }
            return { order, people, found: findClues(permutations(rest).map(order => [first, ...order]), clues) };
        };
        const { order, people, found } = r.until(make, ({ found }) => found && found.clues.length <= 5), asked = r.int(0, 5), right = order[(asked + 3) % 6];
        return options(`${listed(people)} sit around a round table, all facing the middle, with the same distance between them.\n\n${found.clues.map(text => `- ${text}`).join('\n')}\n\nWho sits opposite ${order[asked]}?`, right, order.filter(p => p !== right && p !== order[asked]),
            `Whoever faces the middle has their left neighbor clockwise. Only one order fits, clockwise: ${order.join(', ')}. Opposite ${order[asked]} is ${right}.`, found.isOnly);
    }),
    q('Knights and Liars', 'hard', PUZZLES, r => {
        const make = () => {
            const [a, b, c] = r.sample(NAMES, 3), people = [a, b, c], all = range(0, 7).map(x => [0, 1, 2].map(i => (x >> i & 1) === 1)); // true: a knight
            const says = i => {
                const [j, k] = [0, 1, 2].filter(x => x !== i);
                return r.pick([
                    { text: `"${people[j]} is a liar."`, is: w => !w[j] }, { text: `"${people[k]} is a knight."`, is: w => w[k] }, { text: `"${people[j]} and ${people[k]} are of the same kind."`, is: w => w[j] === w[k] },
                    { text: '"Exactly one of us is a knight."', is: w => w.filter(Boolean).length === 1 }, { text: '"Exactly two of us are knights."', is: w => w.filter(Boolean).length === 2 }, { text: `"${people[j]} and I are different."`, is: w => w[i] !== w[j] },
                    { text: '"At least one of us is a liar."', is: w => w.includes(false) }, { text: `"${people[j]} or ${people[k]} is a liar, or both."`, is: w => !w[j] || !w[k] }
                ]);
            };
            const said = [says(0), says(1), says(2)];
            return { people, said, fits: all.filter(w => said.every(({ is }, i) => is(w) === w[i])) };
        };
        const { people, said, fits } = r.until(make, ({ fits }) => fits.length === 1), [world] = fits, names = w => w.every(Boolean) ? 'all three' : w.some(Boolean) ? people.filter((_, i) => w[i]).join(' and ') : 'nobody';
        const others = r.shuffle(range(0, 7).map(x => names([0, 1, 2].map(i => (x >> i & 1) === 1)))).filter(text => text !== names(world));
        return options(`On an island, knights always tell the truth, and liars always lie. You meet three people.\n\n${people.map((p, i) => `- ${p} says: ${said[i].text}`).join('\n')}\n\nWho is a knight?`, names(world), others,
            `Try all eight cases. Only one of them fits, in which knights say something true and liars something false: ${people.map((p, i) => `${p} is a ${world[i] ? 'knight' : 'liar'}, so what ${p} says is ${world[i] ? 'true' : 'false'}`).join('. ')}.`,
            () => fits.length === 1 && said.every(({ is }, i) => is(world) === world[i]));
    }),
    q('The False Coin', 'medium', PUZZLES, r => {
        const coins = r.until(() => r.int(4, 243), n => n !== 9), answer = Math.ceil(Math.log(coins) / Math.log(3) - 1e-9);
        return number(`One of ${coins} coins is a little lighter than the others. You have a balance with two pans, and no weights.\n\nHow many weighings do you need at most to find it, if you weigh as cleverly as possible?`, answer, 'weighings',
            `Make three groups that are as equal as possible, and weigh two of them: the light one goes up, or it is in the third. So each weighing leaves a third. 3^${answer - 1} = ${3 ** (answer - 1)} is too few for ${coins} coins, and 3^${answer} = ${3 ** answer} is enough.`,
            () => { const worst = [0, 0]; for(let n = 2; n <= coins; n++) worst[n] = 1 + worst[Math.ceil(n / 3)]; return worst[coins]; });
    }),
    q('Doors Open and Close', 'medium', PUZZLES, r => {
        const n = r.int(30, 900), answer = Math.floor(Math.sqrt(n));
        return number(`${n} doors in a row are closed. The first person changes every door, the second every second door, the third every third, and so on, until ${n} people have passed. To change means to open a closed door and close an open one.\n\nHow many doors are open in the end?`, answer, 'doors',
            `Door k is changed once for each divisor of k. Divisors come in pairs, such as 3 · 4 = 12, so the number is even, except for squares. There are ${answer} squares up to ${n}, because ${answer}² = ${answer ** 2}.`,
            () => { const open = Array(n + 1).fill(false); for(let p = 1; p <= n; p++) for(let d = p; d <= n; d += p) open[d] = !open[d]; return open.filter(Boolean).length; });
    }),
    q('Squares on a Board', 'easy', PUZZLES, r => {
        const [a, b] = r.until(() => [r.int(3, 10), r.int(3, 10)], ([a, b]) => a <= b);
        return number(`A board has ${a} rows and ${b} columns of small squares.\n\nHow many squares of all sizes can be found on it, along the lines?`, sum(range(1, a).map(s => (a - s + 1) * (b - s + 1))), 'squares',
            `A square with side s fits in (${a} − s + 1) · (${b} − s + 1) places: ${range(1, a).map(s => (a - s + 1) * (b - s + 1)).join(' + ')} = ${sum(range(1, a).map(s => (a - s + 1) * (b - s + 1)))}.`,
            () => { let found = 0; for(let x = 0; x < a; x++) for(let y = 0; y < b; y++) for(let s = 1; x + s <= a && y + s <= b; s++) found++; return found; });
    }),
    q('What Follows', 'medium', LOGIC, r => {
        const [A, B, C] = r.sample(['painters', 'runners', 'singers', 'cooks', 'gardeners', 'pilots', 'poets'], 3);
        // Each kind of person can exist or not: eight kinds, and every combination of them is a world
        const kinds = range(1, 7), has = (k, i) => (k >> i & 1) === 1, some = (w, i, j) => kinds.some(k => (w >> k & 1) === 1 && has(k, i) && has(k, j)), all = (w, i, j) => kinds.every(k => (w >> k & 1) === 0 || !has(k, i) || has(k, j));
        const exist = w => [0, 1, 2].every(i => some(w, i, i)), names = [A, B, C];
        const say = [[(i, j) => `All ${names[i]} are ${names[j]}`, all, 'all'], [(i, j) => `Some ${names[i]} are ${names[j]}`, some, 'some'], [(i, j) => `No ${names[i]} are ${names[j]}`, (w, i, j) => !some(w, i, j), 'no'], [(i, j) => `Some ${names[i]} are not ${names[j]}`, (w, i, j) => !all(w, i, j), 'not']];
        const worlds = range(0, 127).map(x => x * 2).filter(exist);
        const make = () => { const [p, s] = [r.int(0, 2), r.int(0, 2)], first = r.pick([[0, 1], [1, 0]]), second = r.pick([[1, 2], [2, 1]]), left = worlds.filter(w => say[p][1](w, ...first) && say[s][1](w, ...second)); return { texts: [say[p][0](...first), say[s][0](...second)], left, follows: say.flatMap(([text, is]) => [[0, 2], [2, 0]].map(([i, j]) => ({ text: text(i, j), is: left.every(w => is(w, i, j)) }))) }; };
        const { texts, left, follows } = r.until(make, ({ left }) => left.length > 0), valid = follows.filter(({ is }) => is), nothing = 'None of these follows';
        const wrong = r.shuffle(follows.filter(({ is }) => !is).map(({ text }) => text)), hasRight = valid.length > 0, right = hasRight ? r.pick(valid).text : nothing, all4 = [...r.shuffle([...(hasRight ? [right] : []), ...wrong.slice(0, hasRight ? 2 : 3)]), nothing];
        return { description: `Take these sentences as true. There are ${listed(names)}.\n\n- ${texts[0]}.\n- ${texts[1]}.\n\nWhat has to be true, too?`, question: { type: 'options', hasSeveral: false, isShuffled: false, options: all4.map(text => ({ text, isRight: text === right })) },
            editorial: hasRight ? `Draw a circle for each group. However you draw them so that both sentences are true, "${right}" is true as well. For each of the others there is a drawing in which it is false.` : 'Draw a circle for each group. For each of these there is a drawing in which both sentences are true and it is false. "Some" says nothing about the others, and a group that contains another one can be larger.',
            proof: () => left.length > 0 && follows.filter(({ is, text }) => is && all4.includes(text)).length === (hasRight ? 1 : 0) };
    }),
    q('If and Only If', 'medium', LOGIC, r => {
        const [p, notP, qq, notQ] = r.pick([['it rains', "it doesn't rain", 'the street is wet', "the street isn't wet"], ['the tests fail', "the tests don't fail", 'nothing is released', 'something is released'], ['the number can be divided by 6', "the number can't be divided by 6", 'it is even', 'it is odd'],
            ['the lamp is on', 'the lamp is off', 'somebody is at home', 'nobody is at home'], ['the card is lost', "the card isn't lost", 'the bank blocks it', "the bank doesn't block it"]]);
        const say = (a, b) => `If ${a}, then ${b}.`;
        return options(`"${say(p, qq)}"\n\nWhich sentence says the same?`, say(notQ, notP), [say(qq, p), say(notP, notQ), say(p, notQ)], 'Both are only false in one case: the first part is true and the second is not. Turning the sentence around, or adding "not" to both parts, says something else. Doing both says the same.',
            () => { const cases = [[0, 0], [0, 1], [1, 0], [1, 1]], implies = (a, b) => !a || Boolean(b); return cases.every(([a, b]) => implies(a, b) === implies(!b, !a)) && !cases.every(([a, b]) => implies(a, b) === implies(b, a)); });
    }),
    q('How Are They Related', 'medium', 'Family', r => {
        // Words without he or she, so that no name has to say it
        const steps_ = { parent: 1, child: -1 }, words = { '2': 'grandparent', '-2': 'grandchild', '1,-1': 'sibling', '2,-1': 'aunt or uncle', '1,-2': 'niece or nephew', '2,-2': 'cousin' };
        const [key, right] = r.pick(Object.entries(words)), path = { '2': ['parent', 'parent'], '-2': ['child', 'child'], '1,-1': ['parent', 'child'], '2,-1': ['parent', 'parent', 'child'], '1,-2': ['parent', 'child', 'child'], '2,-2': ['parent', 'parent', 'child', 'child'] }[key], people = r.sample(NAMES, path.length + 1);
        const facts = path.map((step, i) => step === 'parent' ? (r.pick([true, false]) ? `${people[i + 1]} is a parent of ${people[i]}.` : `${people[i]} is a child of ${people[i + 1]}.`) : `${people[i + 1]} is a child of ${people[i]}.`);
        return options(`${r.shuffle(facts).join(' ')} All of them are different people, and nobody is married to a relative.\n\nWhat is ${people.at(-1)} to ${people[0]}?`, `A ${right}`.replace('A aunt', 'An aunt'), r.shuffle(Object.values(words).filter(w => w !== right)).map(w => `A ${w}`.replace('A aunt', 'An aunt')),
            `From ${people[0]}, go step by step: ${path.map((step, i) => `${people[i + 1]} is the ${step} of ${people[i]}`).join(', ')}. That makes ${people.at(-1)} ${right === 'aunt or uncle' ? 'an' : 'a'} ${right}.`,
            () => { const up = path.filter(s => steps_[s] === 1).length, down = path.length - up; return words[[up, -down].filter(x => x !== 0).join(',')] === right; });
    }),
    q('The Other Side of the Die', 'easy', PUZZLES, r => {
        const dice = r.int(2, 5), tops = Array.from({ length: dice }, () => r.int(1, 6));
        return number(`On a normal die, two sides opposite each other have 7 points together. ${dice} dice lie on a table and show ${listed(tops)} on top.\n\nHow many points are on the sides they lie on?`, 7 * dice - sum(tops), 'points',
            `${dice} · 7 = ${7 * dice} for tops and bottoms together. Without the ${sum(tops)} on top, that is ${7 * dice - sum(tops)}.`, () => sum(tops.map(t => 7 - t)));
    })
];
