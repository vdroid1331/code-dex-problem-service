// Counting, probability and whole numbers
const { choose, f, factorial, fraction, gcd, generator, isClose, lcm, NAMES, number, options, permutations, range, ratio, round, sum } = require('./write');

const q = generator('Aptitude');
const [COUNT, PROB, NUM, SETS] = ['Counting', 'Probability', 'Numbers', 'Sets'];
/** All ways to take k of the items, without an order. */
const combinations = (list, k) => k === 0 ? [[]] : list.flatMap((item, i) => combinations(list.slice(i + 1), k - 1).map(rest => [item, ...rest]));
const power = (base, exponent, mod) => { let result = 1; for(let i = 0; i < exponent; i++) result = result * base % mod; return result; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

module.exports = [
    q('Orders of a Word', 'medium', COUNT, r => {
        const word = r.pick(['BANANA', 'LETTER', 'SUCCESS', 'BALLOON', 'COFFEE', 'PEPPER', 'TATTOO', 'KAYAK', 'MAMMAL', 'CHEESE', 'ROBOT', 'HAPPY', 'RADAR', 'SETTLE']);
        const counts = [...new Set(word)].map(letter => [...word].filter(other => other === letter).length), answer = factorial(word.length) / counts.reduce((all, n) => all * factorial(n), 1);
        return number(`In how many different orders can the letters of ${word} be written? They don't have to mean anything.`, answer, 'orders',
            `${word.length} letters have ${word.length}! = ${factorial(word.length)} orders. Swapping equal letters changes nothing, so divide by ${counts.filter(n => n > 1).map(n => `${n}!`).join(' · ')}: ${answer}.`,
            () => { let [left, all] = [word.length, 1]; for(const n of counts) { all *= choose(left, n); left -= n; } return all; });
    }),
    q('Two Who Stay Together', 'medium', COUNT, r => {
        const n = r.int(4, 8), apart = r.pick([true, false]), [x, y] = r.sample(NAMES, 2), together = 2 * factorial(n - 1);
        return number(`${n} friends stand in a row for a photo. ${x} and ${y} ${apart ? "don't want to stand" : 'want to stand'} next to each other.\n\nIn how many orders can they stand?`, apart ? factorial(n) - together : together, 'orders',
            `Take ${x} and ${y} as one person: ${n - 1}! = ${factorial(n - 1)} orders, and the two can swap, so ${together}.${apart ? ` All orders are ${n}! = ${factorial(n)}, and ${factorial(n)} − ${together} = ${factorial(n) - together} are left.` : ''}`,
            () => { let places = 0; for(let i = 0; i < n; i++) for(let j = 0; j < n; j++) if(i !== j && (Math.abs(i - j) === 1) !== apart) places++; return places * factorial(n - 2); });
    }),
    q('Numbers From Digits', 'medium', COUNT, r => {
        const digits = r.sample(range(1, 9), r.int(5, 6)).sort(), length = r.int(3, 4), isEven = r.until(() => r.pick([0, 1]), want => digits.some(d => (d % 2 === 0) === (want === 1))) === 1;
        const last = digits.filter(d => (d % 2 === 0) === isEven).length;
        let answer = last;
        for(let i = 1; i < length; i++) answer *= digits.length - i;
        return number(`How many ${isEven ? 'even' : 'odd'} numbers with ${length} digits can be made from ${digits.join(', ')}, if no digit is used twice?`, answer, 'numbers',
            `Start with the last digit, because it decides: ${plural(last, 'choice')}. The other places have ${range(1, length - 1).map(i => digits.length - i).join(' · ')} choices. Together: ${answer}.`,
            () => range(10 ** (length - 1), 10 ** length - 1).filter(n => { const s = String(n); return n % 2 === (isEven ? 0 : 1) && new Set(s).size === length && [...s].every(d => digits.includes(Number(d))); }).length);
    }),
    q('A Team From Two Groups', 'medium', COUNT, r => {
        const [a, b, x, y] = r.until(() => [r.int(4, 9), r.int(4, 9), r.int(1, 4), r.int(1, 4)], ([a, b, x, y]) => x < a && y < b);
        return number(`A team needs ${plural(x, 'developer')} and ${plural(y, 'tester')}. There are ${a} developers and ${b} testers.\n\nHow many different teams are possible?`, choose(a, x) * choose(b, y), 'teams',
            `${choose(a, x)} ways to choose ${x} of ${a}, and for each ${choose(b, y)} ways to choose ${y} of ${b}: ${choose(a, x) * choose(b, y)}.`, () => combinations(range(1, a), x).length * combinations(range(1, b), y).length);
    }),
    q('At Least One of Them', 'hard', COUNT, r => {
        const [a, b, size] = r.until(() => [r.int(4, 7), r.int(3, 6), r.int(3, 4)], ([a, , size]) => a >= size);
        return number(`A group of ${size} is chosen from ${a} students and ${b} teachers. There has to be at least one teacher.\n\nHow many groups are possible?`, choose(a + b, size) - choose(a, size), 'groups',
            `All groups are ${choose(a + b, size)}. Those with only students are ${choose(a, size)}. The others have a teacher: ${choose(a + b, size) - choose(a, size)}.`,
            () => combinations(range(1, a + b), size).filter(group => group.some(i => i > a)).length);
    }),
    q('Everybody Shakes Hands', 'easy', COUNT, r => {
        const n = r.int(6, 40);
        return number(`At a meeting, everybody shakes hands with everybody else once. There are ${n * (n - 1) / 2} handshakes.\n\nHow many people are there?`, n, 'people',
            `n people give n · (n − 1) / 2 handshakes. So n · (n − 1) = ${n * (n - 1)} = ${n} · ${n - 1}.`, () => { let [people, shakes] = [1, 0]; while(shakes < n * (n - 1) / 2) shakes += people++; return people; });
    }),
    q('Around a Table', 'medium', COUNT, r => {
        const n = r.int(4, 8), pair = r.pick([true, false]), [x, y] = r.sample(NAMES, 2), answer = pair ? 2 * factorial(n - 2) : factorial(n - 1);
        return number(`${n} people sit down at a round table. Only who sits next to whom on which side counts, not the chair.${pair ? ` ${x} and ${y} are among them, and sit next to each other.` : ''}\n\nHow many ways are there?`, answer, 'ways',
            `${pair ? `Take ${x} and ${y} as one: ${n - 1} around a table have ${n - 2}! = ${factorial(n - 2)} orders, and the two can swap.` : `Turning everybody changes nothing, so let one person sit down first. The other ${n - 1} have ${n - 1}! orders.`} That is ${answer}.`,
            () => permutations(range(1, n - 1)).filter(order => !pair || order[0] === 1 || order[n - 2] === 1).length);
    }),
    q('Ways Through the City', 'medium', COUNT, r => {
        const [w, h] = [r.int(3, 7), r.int(2, 5)];
        return number(`The streets of a city are a grid. The station is ${w} blocks to the east and ${h} blocks to the north.\n\nHow many shortest ways lead there?`, choose(w + h, h), 'ways',
            `Every way has ${w + h} blocks, and ${h} of them go north. Choosing which: ${choose(w + h, h)}.`, () => { const ways = Array.from({ length: h + 1 }, () => Array(w + 1).fill(1)); for(let i = 1; i <= h; i++) for(let j = 1; j <= w; j++) ways[i][j] = ways[i - 1][j] + ways[i][j - 1]; return ways[h][w]; });
    }),
    q('Diagonals', 'easy', COUNT, r => {
        const n = r.int(5, 20);
        return number(`How many diagonals does a polygon with ${n} corners have?`, n * (n - 3) / 2, 'diagonals',
            `From each corner there is one to all others but itself and its two neighbors: ${n} · ${n - 3}. That counts each twice: ${n * (n - 3) / 2}.`, () => combinations(range(0, n - 1), 2).filter(([a, b]) => b - a !== 1 && b - a !== n - 1).length);
    }),
    q('Sweets for Children', 'hard', COUNT, r => {
        const children = r.int(3, 4), sweets = r.int(6, 12), all = r.pick([true, false]), answer = all ? choose(sweets - 1, children - 1) : choose(sweets + children - 1, children - 1);
        return number(`${sweets} equal sweets are given to ${children} children. ${all ? 'Every child gets at least one.' : 'Some may get none.'}\n\nHow many ways are there?`, answer, 'ways',
            `Put the sweets in a row, and ${children - 1} walls between them. ${all ? `Each wall takes one of the ${sweets - 1} gaps` : `Of ${sweets + children - 1} places, ${children - 1} are walls`}: ${answer} ways.`,
            () => { const count = (left, n) => n === 1 ? (left >= (all ? 1 : 0) ? 1 : 0) : sum(range(all ? 1 : 0, left).map(x => count(left - x, n - 1))); return count(sweets, children); });
    }),
    q('Cubes With Paint', 'medium', COUNT, r => {
        const n = r.int(3, 9), sides = r.int(0, 3), answer = [(n - 2) ** 3, 6 * (n - 2) ** 2, 12 * (n - 2), 8][sides];
        return number(`A cube is painted on all sides, and then cut into ${n} · ${n} · ${n} small cubes.\n\nHow many of them have paint on ${sides === 0 ? 'no side at all' : `exactly ${plural(sides, 'side')}`}?`, answer, 'cubes',
            [`These are inside: (${n} − 2)³ = ${answer}.`, `These are in the middle of the 6 faces, (${n} − 2)² on each: ${answer}.`, `These are on the 12 edges, but not at the corners: 12 · (${n} − 2) = ${answer}.`, 'These are the 8 corners, however many cubes there are.'][sides],
            () => { let found = 0; for(let x = 0; x < n; x++) for(let y = 0; y < n; y++) for(let z = 0; z < n; z++) if([x, y, z].filter(v => v === 0 || v === n - 1).length === sides) found++; return found; });
    }),
    q('Socks in the Dark', 'easy', COUNT, r => {
        const colors = r.shuffle(['red', 'blue', 'green', 'black', 'white']).slice(0, r.int(3, 5)).map(color => [color, r.int(5, 20)]), same = r.int(2, 4);
        return number(`A drawer has ${colors.map(([color, n]) => `${n} ${color}`).join(', ')} socks. It is dark.\n\nHow many socks do you have to take to be sure that ${same} have the same color?`, colors.length * (same - 1) + 1, 'socks',
            `In the worst case you get ${same - 1} of each of the ${colors.length} colors first: ${colors.length * (same - 1)}. The next one makes it ${same}. How many there are of each doesn't matter.`,
            () => { const taken = colors.map(() => 0); let n = 0; while(true) { n++; const next = taken.findIndex(count => count < same - 1); if(next < 0) return n; taken[next]++; } });
    }),

    q('Two Dice', 'easy', PROB, r => {
        const target = r.int(4, 10), kind = r.pick(['exactly', 'at least']), dice = range(1, 6).flatMap(a => range(1, 6).map(b => a + b)), hits = dice.filter(x => kind === 'exactly' ? x === target : x >= target).length;
        return options(`Two fair dice are rolled.\n\nHow likely is it that the sum is ${kind} ${target}?`, fraction(hits, 36), [fraction(hits + 1, 36), fraction(hits - 1, 36), fraction(target, 36), fraction(1, 11), fraction(hits + 2, 36), fraction(hits + 3, 36)],
            `There are 36 results, all as likely. ${hits} of them have a sum of ${kind} ${target}: ${fraction(hits, 36)}.`, () => { const ways = s => 6 - Math.abs(s - 7); return hits === (kind === 'exactly' ? ways(target) : sum(range(target, 12).map(ways))); });
    }),
    q('Two of the Same Color', 'medium', PROB, r => {
        const [a, b] = r.until(() => [r.int(3, 9), r.int(3, 9)], ([a, b]) => a !== b), n = a + b, hits = a * (a - 1) + b * (b - 1), all = n * (n - 1);
        return options(`A bag has ${a} red and ${b} blue balls. Two are taken out, without putting the first one back.\n\nHow likely is it that both have the same color?`, fraction(hits, all), [fraction(a * a + b * b, n * n), fraction(2 * a * b, all), fraction(a * (a - 1), all), fraction(b * (b - 1), all), fraction(1, 2)],
            `Both red: ${a}/${n} · ${a - 1}/${n - 1}. Both blue: ${b}/${n} · ${b - 1}/${n - 1}. The sum is ${hits}/${all} = ${fraction(hits, all)}.`,
            () => { const pairs = combinations(range(1, n), 2); return isClose(pairs.filter(([x, y]) => (x <= a) === (y <= a)).length / pairs.length, hits / all); });
    }),
    q('At Least One Hit', 'medium', PROB, r => {
        const chances = r.sample([20, 25, 30, 40, 50, 60, 75, 80], r.int(2, 3)), miss = chances.reduce((all, p) => all * (1 - p / 100), 1);
        return number(`${chances.length} archers shoot at a target once. They hit with a chance of ${chances.map(p => `${p}%`).join(', ')}, and don't influence each other.\n\nHow likely is it, in percent, that at least one hits?`, round((1 - miss) * 100, 6), '%',
            `All miss with a chance of ${chances.map(p => round(1 - p / 100)).join(' · ')} = ${round(miss, 4)}. Otherwise at least one hits: ${round((1 - miss) * 100)}%.`,
            () => { let p = 0; for(let set = 1; set < 2 ** chances.length; set++) p += chances.reduce((all, c, i) => all * (set >> i & 1 ? c : 100 - c) / 100, 1); return p * 100; });
    }),
    q('Heads Several Times', 'medium', PROB, r => {
        const n = r.int(3, 7), k = r.int(1, n - 1);
        return options(`A fair coin is thrown ${n} times.\n\nHow likely is it that it shows heads exactly ${k === 1 ? 'once' : `${k} times`}?`, fraction(choose(n, k), 2 ** n), [fraction(k, n), fraction(1, 2 ** n), fraction(1, 2 ** k), fraction(choose(n, k) + 1, 2 ** n), fraction(choose(n, k) + 2, 2 ** n), fraction(1, n)],
            `There are 2^${n} = ${2 ** n} results. In ${choose(n, k)} of them, ${k} of the ${n} are heads: ${fraction(choose(n, k), 2 ** n)}.`, () => range(0, 2 ** n - 1).filter(x => x.toString(2).split('1').length - 1 === k).length === choose(n, k));
    }),
    q('A Test for an Illness', 'hard', PROB, r => {
        const sick = r.pick([1, 2, 5, 10]), finds = r.pick([80, 90, 95, 99]), wrong = r.pick([1, 5, 10]), hit = sick * finds, false_ = (100 - sick) * wrong;
        return number(`${sick}% of people have an illness. A test finds it in ${finds}% of those who have it, but also says "ill" for ${wrong}% of those who don't.\n\nSomebody's test says "ill". How likely, in percent, is it that this is true?`, hit / (hit + false_) * 100, '%',
            `Of 10000 people, ${sick * 100} are ill, and the test finds ${hit} of them. Of the ${(100 - sick) * 100} others, it says "ill" for ${false_}. So ${hit} of ${hit + false_} are really ill: ${round(hit / (hit + false_) * 100)}%.`,
            () => { const p = sick / 100, says = p * finds / 100 + (1 - p) * wrong / 100; return finds / 100 * p / says * 100; });
    }),
    q('Is the Game Worth It', 'medium', PROB, r => {
        const win = r.int(6, 40) * 3, face = r.int(1, 2), cost = r.int(5, 30), mean = win * face / 6 - cost;
        return number(`A game costs ${cost} rupees. You roll a die, and get ${win} rupees if it shows ${face === 1 ? 'a six' : 'a five or a six'}.\n\nHow much do you win on average in each game? Write a minus if you lose.`, mean, 'rupees',
            `In ${face} of 6 cases you get ${win} rupees, so ${win} · ${face}/6 = ${round(win * face / 6)} on average. Without the ${cost} rupees it costs, that is ${round(mean)}.`, () => sum(range(1, 6).map(x => (x > 6 - face ? win : 0) - cost)) / 6);
    }),

    q('The Last Digit', 'medium', NUM, r => {
        const base = r.until(() => r.int(12, 99), b => ![0, 1, 5, 6].includes(b % 10)), exponent = r.int(20, 200), cycle = range(1, 4).map(e => power(base, e, 10)), length = cycle[1] === cycle[3] && cycle[0] === cycle[2] ? 2 : 4;
        return number(`What is the last digit of ${f(`${base}^{${exponent}}`)}?`, power(base, exponent, 10), '',
            `Only the last digit counts. The powers of ${base % 10} end in ${cycle.slice(0, length).join(', ')}, and then start again. ${exponent} = ${length} · ${Math.floor(exponent / length)} + ${exponent % length}, so it is the ${exponent % length === 0 ? 'last' : ['first', 'second', 'third'][exponent % length - 1]} of them.`,
            () => Number(BigInt(base) ** BigInt(exponent) % 10n));
    }),
    q('What Is Left After Dividing', 'hard', NUM, r => {
        const [base, mod, exponent] = r.until(() => [r.int(2, 12), r.pick([7, 9, 11, 13]), r.int(20, 150)], ([b, m]) => gcd(b, m) === 1 && b % m !== 1);
        const cycle = range(1, mod).find(e => power(base, e, mod) === 1);
        return number(`What is the remainder when ${f(`${base}^{${exponent}}`)} is divided by ${mod}?`, power(base, exponent, mod), '',
            `${f(`${base}^{${cycle}}`)} has the remainder 1, so only ${exponent} mod ${cycle} = ${exponent % cycle} counts: ${f(`${base}^{${exponent % cycle}}`)} has the remainder ${power(base, exponent % cycle, mod)}.`, () => Number(BigInt(base) ** BigInt(exponent) % BigInt(mod)));
    }),
    q('Zeros at the End', 'medium', NUM, r => {
        const n = r.int(20, 400), answer = sum([5, 25, 125].map(p => Math.floor(n / p)));
        return number(`How many zeros are at the end of ${n}! = 1 · 2 · 3 · … · ${n}?`, answer, 'zeros',
            `Each zero needs a 2 and a 5, and there are more than enough twos. The fives: ${[5, 25, 125].filter(p => p <= n).map(p => `${Math.floor(n / p)} from the multiples of ${p}`).join(', ')}. Together ${answer}.`,
            () => { let product = 1n; for(let i = 2n; i <= n; i++) product *= i; return String(product).match(/0*$/)[0].length; });
    }),
    q('How Many Divisors', 'medium', NUM, r => {
        const [a, b, c] = r.until(() => [r.int(1, 5), r.int(1, 3), r.int(0, 2)], ([a, b, c]) => 2 ** a * 3 ** b * 5 ** c < 2000), n = 2 ** a * 3 ** b * 5 ** c;
        return number(`How many whole numbers divide ${n}? Count 1 and ${n}, too.`, (a + 1) * (b + 1) * (c + 1), 'numbers',
            `${n} = ${f([[2, a], [3, b], [5, c]].filter(([, e]) => e > 0).map(([p, e]) => e === 1 ? p : `${p}^{${e}}`).join(' \\cdot '))}. A divisor takes each prime as often as it likes, up to that: ${[a, b, c].filter(e => e > 0).map(e => e + 1).join(' · ')} = ${(a + 1) * (b + 1) * (c + 1)}.`,
            () => range(1, n).filter(d => n % d === 0).length);
    }),
    q('Lights That Blink', 'easy', NUM, r => {
        const [a, b, c] = r.until(() => [r.int(4, 30), r.int(4, 30), r.int(4, 30)], v => new Set(v).size === 3 && v.reduce(lcm) <= 1800), all = [a, b, c].reduce(lcm);
        return number(`Three lights blink every ${a}, ${b} and ${c} seconds. They have just blinked together.\n\nIn how many seconds do they blink together again?`, all, 'seconds', `The smallest number that ${a}, ${b} and ${c} divide is ${all}.`, () => range(1, 1800).find(t => [a, b, c].every(x => t % x === 0)));
    }),
    q('The Largest Tiles', 'easy', NUM, r => {
        const [a, b] = r.until(() => { const s = r.int(4, 30) * 5; return [s * r.int(3, 20), s * r.int(3, 20)]; }, ([a, b]) => a !== b), g = gcd(a, b);
        return number(`A floor of ${a} by ${b} cm is covered with equal square tiles, as large as possible. None is cut.\n\nHow many tiles are needed?`, a / g * b / g, 'tiles',
            `The side has to divide both lengths. The largest such number is ${g} cm. That makes ${a / g} · ${b / g} = ${a / g * b / g} tiles.`, () => { const s = range(1, Math.min(a, b)).reverse().find(x => a % x === 0 && b % x === 0); return a * b / (s * s); });
    }),
    q('Always One Left Over', 'medium', NUM, r => {
        const divisors = r.until(() => r.sample(range(3, 12), 3).sort((a, b) => a - b), v => v.reduce(lcm) <= 1000), rest = r.int(1, 2), all = divisors.reduce(lcm);
        return number(`What is the smallest number larger than ${rest} that has the remainder ${rest} when it is divided by ${divisors[0]}, by ${divisors[1]} and by ${divisors[2]}?`, all + rest, '',
            `Without the ${rest}, all three divide it. The smallest such number is ${all}, so it is ${all} + ${rest} = ${all + rest}.`, () => range(rest + 1, 2000).find(x => divisors.every(d => x % d === rest)));
    }),
    q('Multiples of One or the Other', 'medium', NUM, r => {
        const [a, b] = r.until(() => [r.int(2, 9), r.int(3, 12)], ([a, b]) => a < b && b % a !== 0), n = r.int(10, 60) * 10, both = lcm(a, b), answer = Math.floor(n / a) + Math.floor(n / b) - Math.floor(n / both);
        return number(`How many of the numbers from 1 to ${n} can be divided by ${a} or by ${b}?`, answer, 'numbers',
            `${Math.floor(n / a)} by ${a}, and ${Math.floor(n / b)} by ${b}. Those that both divide are the multiples of ${both}. They were counted twice: ${Math.floor(n / a)} + ${Math.floor(n / b)} − ${Math.floor(n / both)} = ${answer}.`, () => range(1, n).filter(x => x % a === 0 || x % b === 0).length);
    }),
    q('Digits the Other Way Round', 'medium', NUM, r => {
        const [a, b] = r.until(() => [r.int(1, 9), r.int(1, 9)], ([a, b]) => a > b);
        return number(`A number has two digits with the sum ${a + b}. If they swap places, the number gets ${9 * (a - b)} smaller.\n\nWhat is the number?`, 10 * a + b, '',
            `Swapping changes 10a + b to 10b + a, which is 9 · (a − b) less. So a − b = ${a - b}, and a + b = ${a + b}: ${a} and ${b}.`, () => range(10, 99).find(x => { const [p, s] = [Math.floor(x / 10), x % 10]; return p + s === a + b && x - (10 * s + p) === 9 * (a - b); }));
    }),
    q('A Long Sum', 'easy', NUM, r => {
        const start = r.int(1, 20), step = r.int(2, 9), n = r.int(15, 60), end = start + step * (n - 1);
        return number(`What is ${start} + ${start + step} + ${start + 2 * step} + … + ${end}? Each number is ${step} larger than the one before.`, n * (start + end) / 2, '',
            `There are (${end} − ${start}) / ${step} + 1 = ${n} numbers, with an average of (${start} + ${end}) / 2 = ${(start + end) / 2}. The sum is ${n * (start + end) / 2}.`, () => sum(range(start, end, step)));
    }),
    q('Bacteria', 'medium', NUM, r => {
        const minutes = r.pick([10, 15, 20, 30]), start = r.int(2, 9), hours = r.int(2, 3), doublings = hours * 60 / minutes;
        return number(`Bacteria double every ${minutes} minutes. At first there are ${start}.\n\nHow many are there after ${hours} hours?`, start * 2 ** doublings, 'bacteria', `${hours} hours have ${doublings} times ${minutes} minutes: ${start} · 2^${doublings} = ${start * 2 ** doublings}.`, () => { let n = start; for(let t = 0; t < hours * 60; t += minutes) n *= 2; return n; });
    }),
    q('Neither Tea nor Coffee', 'easy', SETS, r => {
        const [both, tea, coffee, none] = [r.int(3, 25), r.int(5, 40), r.int(5, 40), r.int(2, 20)], all = both + tea + coffee + none;
        return number(`Of ${all} people in an office, ${tea + both} drink tea and ${coffee + both} drink coffee. ${both} drink both.\n\nHow many drink neither?`, none, 'people',
            `${tea + both} + ${coffee + both} counts the ${both} twice, so ${tea + coffee + both} drink something. ${all} − ${tea + coffee + both} = ${none}.`, () => all - tea - coffee - both);
    }),
    q('At Least How Many Do Both', 'hard', SETS, r => {
        const [a, b, c] = r.until(() => [r.int(70, 95, 5), r.int(70, 95, 5), r.int(70, 95, 5)], ([a, b, c]) => a + b + c > 205);
        return number(`In a class, ${a}% passed maths, ${b}% physics and ${c}% chemistry.\n\nHow many percent passed all three, at least?`, a + b + c - 200, '%',
            `${100 - a}%, ${100 - b}% and ${100 - c}% failed in one. In the worst case these are all different people: ${300 - a - b - c}%. The other ${a + b + c - 200}% passed everything.`, () => 100 - (100 - a) - (100 - b) - (100 - c));
    }),
    q('Not the Green One', 'easy', PROB, r => {
        const [a, b, c] = r.sample(range(2, 12), 3);
        return options(`A box has ${a} red, ${b} green and ${c} yellow pens. One is taken without looking.\n\nHow likely is it that it is not green?`, fraction(a + c, a + b + c), [fraction(b, a + b + c), fraction(a + c, a + b + c + 1), fraction(1, 3), fraction(2, 3), fraction(a, a + b + c)],
            `${a + c} of the ${a + b + c} pens are not green: ${fraction(a + c, a + b + c)}.`, () => ratio(a + c, a + b + c) === ratio((a + b + c) - b, a + b + c));
    })
];
