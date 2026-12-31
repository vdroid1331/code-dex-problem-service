// Ratios, averages, ages, mixtures, and more people for the same work
const { gcd, generator, isClose, NAMES, number, options, range, ratio, round, sum } = require('./write');

const q = generator('Aptitude');
const [RATIO, AVERAGE, AGES, MIX] = ['Ratios', 'Averages', 'Ages', 'Mixtures'];
const coprime = (r, min, max) => r.until(() => [r.int(min, max), r.int(min, max)], ([a, b]) => a !== b && gcd(a, b) === 1);

module.exports = [
    q('Three Friends Share', 'easy', RATIO, r => {
        const parts = r.sample(range(2, 9), 3), unit = r.int(5, 60) * 10, [a, b, c] = r.sample(NAMES, 3);
        return number(`${a}, ${b} and ${c} share ${sum(parts) * unit} rupees in the ratio ${parts.join(' : ')}.\n\nHow much does ${b} get?`, parts[1] * unit, 'rupees',
            `There are ${sum(parts)} parts, and each is ${sum(parts) * unit} / ${sum(parts)} = ${unit} rupees. ${b} gets ${parts[1]} of them: ${parts[1] * unit}.`, () => sum(parts) * unit * (parts[1] / sum(parts)));
    }),
    q('One Gets More Than the Other', 'easy', RATIO, r => {
        const [a, b] = coprime(r, 2, 11), unit = r.int(3, 40) * 5, [x, y] = r.sample(NAMES, 2), more = Math.abs(a - b) * unit;
        return number(`${x} and ${y} share some money in the ratio ${a} : ${b}. ${a > b ? x : y} gets ${more} rupees more than ${a > b ? y : x}.\n\nHow much money is it in all?`, (a + b) * unit, 'rupees',
            `The difference is ${Math.abs(a - b)} of ${a + b} parts, so a part is ${more} / ${Math.abs(a - b)} = ${unit}, and all is ${a + b} · ${unit} = ${(a + b) * unit}.`,
            () => range(1, 20000).find(t => isClose(Math.abs(t * a - t * b) / (a + b), more)));
    }),
    q('Coins in a Bag', 'medium', RATIO, r => {
        const [a, b, c] = r.sample(range(1, 7), 3), unit = r.int(4, 40), value = (a + 2 * b + 5 * c) * unit;
        return number(`A bag has coins of 1, 2 and 5 rupees in the ratio ${a} : ${b} : ${c}. Together they are worth ${value} rupees.\n\nHow many coins of 2 rupees are there?`, b * unit, 'coins',
            `${a} + ${b} + ${c} coins are worth ${a} · 1 + ${b} · 2 + ${c} · 5 = ${a + 2 * b + 5 * c} rupees. There are ${value} / ${a + 2 * b + 5 * c} = ${unit} such groups, so ${b} · ${unit} = ${b * unit} coins.`,
            () => b * range(1, 100).find(k => k * a + 2 * k * b + 5 * k * c === value));
    }),
    q('New Students Change the Ratio', 'medium', RATIO, r => {
        const [a, b, c, unit, more] = r.until(() => { const a = r.int(2, 7), b = r.int(2, 7), c = r.int(2, 9), unit = r.int(4, 30); return [a, b, c, unit, c * unit - a * unit]; }, ([a, b, c, , more]) => gcd(a, b) === 1 && gcd(b, c) === 1 && more > 0);
        return number(`A school has boys and girls in the ratio ${a} : ${b}. ${more} more boys come, and the ratio becomes ${c} : ${b}.\n\nHow many girls are there?`, b * unit, 'girls',
            `The girls stay ${b} parts, and the boys go from ${a} to ${c}. So ${c - a} ${c - a === 1 ? 'part is' : 'parts are'} ${more}, a part is ${unit}, and there are ${b} · ${unit} = ${b * unit} girls.`,
            () => range(1, 2000).find(g => isClose((g * a / b + more) / g, c / b)));
    }),
    q('Partners Who Came Later', 'hard', RATIO, r => {
        const [m1, m2, late, profit] = r.until(() => { const m1 = r.int(2, 9) * 10000, m2 = r.int(2, 9) * 10000, late = r.int(2, 8); return [m1, m2, late, (m1 * 12 + m2 * (12 - late)) / gcd(m1 * 12, m2 * (12 - late)) * r.int(2, 20) * 100]; }, ([m1, m2, , p]) => m1 !== m2 && p < 300000);
        const [x, y] = r.sample(NAMES, 2), share = profit * m2 * (12 - late) / (m1 * 12 + m2 * (12 - late));
        return number(`${x} starts a business with ${m1} rupees. After ${late} months, ${y} joins with ${m2}. At the end of the year there is a profit of ${profit} rupees, shared by money and time.\n\nHow much does ${y} get?`, share, 'rupees',
            `Money times months is ${m1} · 12 for ${x} and ${m2} · ${12 - late} for ${y}: a ratio of ${ratio(m1 * 12, m2 * (12 - late))}. So ${y} gets ${share}.`,
            () => { let [a, b] = [0, 0]; for(let month = 0; month < 12; month++) { a += m1; if(month >= late) b += m2; } return profit * b / (a + b); });
    }),
    q('Two Ratios Become One', 'medium', RATIO, r => {
        const [a, b] = coprime(r, 2, 9), [c, d] = r.until(() => coprime(r, 2, 9), ([c]) => c !== b);
        const right = ratio(a * c, b * d);
        return options(`A : B is ${a} : ${b}, and B : C is ${c} : ${d}.\n\nWhat is A : C?`, right, [ratio(a, d), ratio(a * d, b * c), ratio(b * d, a * c), ratio(a * c + 1, b * d), ratio(a + c, b + d)].filter(text => text !== right),
            `Multiply both: A / C = ${a} / ${b} · ${c} / ${d} = ${a * c} / ${b * d}, which is ${right}.`, () => { const B = b * c, A = a * c, C = B * d / c; return ratio(A, C) === right; });
    }),
    q('More Painters, Fewer Days', 'medium', RATIO, r => {
        const [p1, d1, h1, p2, h2, days] = r.until(() => { const v = [r.int(4, 20), r.int(4, 20), r.int(5, 9), r.int(4, 24), r.int(5, 10)]; return [...v, v[0] * v[1] * v[2] / v[3] / v[4]]; }, v => Number.isInteger(v[5]) && v[0] !== v[3] && v[5] < 40);
        return number(`${p1} painters need ${d1} days for a building if they work ${h1} hours a day.\n\nHow many days do ${p2} painters need who work ${h2} hours a day?`, days, 'days',
            `The work is ${p1} · ${d1} · ${h1} = ${p1 * d1 * h1} hours. In a day, the others do ${p2} · ${h2} = ${p2 * h2}, so they need ${days} days.`,
            () => { const perHour = 1 / (p1 * d1 * h1); let done = 0, n = 0; while(done < 1 - 1e-9) { done += p2 * h2 * perHour; n++; } return n; });
    }),
    q('Food for a Camp', 'medium', RATIO, r => {
        const [people, days, after, more, left] = r.until(() => { const p = r.int(4, 30) * 10, d = r.int(15, 50), a = r.int(4, 14), m = r.int(1, 20) * 10; return [p, d, a, m, p * (d - a) / (p + m)]; }, v => Number.isInteger(v[4]));
        return number(`A camp has food for ${people} people and ${days} days. After ${after} days, ${more} more people come.\n\nFor how many more days does the food last?`, left, 'days',
            `There is still food for ${people} people and ${days - after} days: ${people * (days - after)} portions. For ${people + more} people that is ${left} days.`,
            () => { let food = people * days - people * after, n = 0; while(food >= people + more) { food -= people + more; n++; } return n; });
    }),
    q('From Map to Road', 'easy', RATIO, r => {
        const scale = r.pick([25000, 50000, 100000, 200000]), cm = r.int(4, 40) / 2;
        return number(`A map has the scale 1 : ${scale}. Two villages are ${cm} cm apart on it.\n\nHow far is it really?`, cm * scale / 100000, 'km',
            `${cm} · ${scale} = ${cm * scale} cm, and a kilometer has 100000 cm: ${round(cm * scale / 100000, 3)} km.`, () => { const kmPerCm = scale / 100 / 1000; return cm * kmPerCm; });
    }),

    q('One More in the Team', 'easy', AVERAGE, r => {
        const [n, mean, change] = r.until(() => [r.int(4, 14), r.int(20, 60), r.pick([-3, -2, -1, 1, 2, 3])], ([n, mean, change]) => mean + change * (n + 1) >= 14 && mean + change * (n + 1) < 100);
        const age = mean + change * (n + 1);
        return number(`${n} players are ${mean} years old on average. With one more, the average is ${mean + change}.\n\nHow old is the new one?`, age, 'years',
            `Before, the sum was ${n} · ${mean} = ${n * mean}. Now it is ${n + 1} · ${mean + change} = ${(n + 1) * (mean + change)}. The difference is ${age}.`, () => range(1, 200).find(x => isClose((n * mean + x) / (n + 1), mean + change)));
    }),
    q('A Number Read Wrong', 'easy', AVERAGE, r => {
        const n = r.pick([10, 20, 25, 40, 50]), mean = r.int(30, 70), [wrong, right] = r.until(() => [r.int(20, 90), r.int(20, 90)], ([a, b]) => a !== b);
        const fixed = mean + (right - wrong) / n;
        return number(`The average of ${n} marks is ${mean}. Then somebody sees that a ${right} was read as ${wrong}.\n\nWhat is the right average?`, fixed, '',
            `The sum changes by ${right - wrong}, so the average changes by ${right - wrong} / ${n} = ${round((right - wrong) / n)}, to ${round(fixed)}.`, () => (n * mean - wrong + right) / n);
    }),
    q('Two Classes Together', 'easy', AVERAGE, r => {
        const [a, b, x, y] = r.until(() => [r.int(15, 45), r.int(15, 45), r.int(40, 90), r.int(40, 90)], ([a, b, x, y]) => a !== b && Math.abs(x - y) > 4);
        const mean = (a * x + b * y) / (a + b);
        return number(`A class of ${a} has ${x} marks on average, and a class of ${b} has ${y}.\n\nWhat is the average of all students?`, mean, 'marks',
            `(${a} · ${x} + ${b} · ${y}) / ${a + b} = ${a * x + b * y} / ${a + b} = ${round(mean)}. It is not just the middle of ${x} and ${y}, because one class is larger.`, () => sum([...Array(a).fill(x), ...Array(b).fill(y)]) / (a + b));
    }),
    q('Somebody Is Replaced', 'medium', AVERAGE, r => {
        const n = r.int(5, 15), old = r.int(48, 75), change = r.pick([1, 1.5, 2, 2.5, 3]);
        return number(`In a boat with ${n} rowers, somebody with ${old} kg is replaced. The average weight goes up by ${change} kg.\n\nHow heavy is the new one?`, old + n * change, 'kg',
            `The sum goes up by ${n} · ${change} = ${n * change} kg, and all of that is the difference between the two: ${old} + ${n * change} = ${old + n * change}.`,
            () => { const team = Array(n).fill(70); team[0] = old; const target = (sum(team) / n + change) * n; return target - sum(team.slice(1)); });
    }),
    q('Numbers That Follow Each Other', 'easy', AVERAGE, r => {
        const n = r.pick([5, 7, 9, 11]), step = r.pick([1, 2]), middle = r.int(20, 90) * step + (step === 2 ? r.int(0, 1) : 0);
        const kind = step === 1 ? 'numbers in a row, such as 4, 5, 6,' : middle % 2 === 0 ? 'even numbers in a row' : 'odd numbers in a row';
        return number(`The average of ${n} ${kind} is ${middle}.\n\nWhat is the largest one?`, middle + step * (n - 1) / 2, '',
            `The average is the one in the middle. After it come ${(n - 1) / 2} more, each ${step} larger: ${middle} + ${step * (n - 1) / 2} = ${middle + step * (n - 1) / 2}.`,
            () => range(1, 400).find(top => sum(range(top - step * (n - 1), top, step)) === n * middle));
    }),
    q('What the Next Test Needs', 'easy', AVERAGE, r => {
        const [marks, goal, next] = r.until(() => { const marks = Array.from({ length: r.int(3, 5) }, () => r.int(55, 95)), goal = r.int(65, 92); return [marks, goal, goal * (marks.length + 1) - sum(marks)]; }, v => v[2] >= 50 && v[2] <= 100);
        return number(`${r.pick(NAMES)} had ${marks.join(', ')} marks in the last tests.\n\nHow many are needed in the next one for an average of ${goal}?`, next, 'marks',
            `${marks.length + 1} tests with ${goal} on average are ${goal * (marks.length + 1)} marks. There are ${sum(marks)}, so ${next} are missing.`, () => range(0, 100).find(x => isClose(sum([...marks, x]) / (marks.length + 1), goal)));
    }),

    q('Ratios of Two Ages', 'medium', AGES, r => {
        const [now1, now2, years] = r.until(() => [r.int(6, 50), r.int(6, 50), r.int(3, 15)], ([a, b, y]) => a < b && gcd(a, b) > 2 && gcd(a + y, b + y) > 1 && b / gcd(a, b) < 10 && (b + y) / gcd(a + y, b + y) < 10);
        const [x, y] = r.sample(NAMES, 2);
        return number(`The ages of ${x} and ${y} are in the ratio ${ratio(now1, now2)}. In ${years} years it is ${ratio(now1 + years, now2 + years)}.\n\nHow old is ${y} now?`, now2, 'years',
            `Call the ages ${now1 / gcd(now1, now2)}x and ${now2 / gcd(now1, now2)}x. With ${years} more, the ratio is ${ratio(now1 + years, now2 + years)}, which gives x = ${gcd(now1, now2)}. So ${y} is ${now2}, and in ${years} years the two are ${now1 + years} and ${now2 + years}.`,
            () => now2 / gcd(now1, now2) * range(1, 200).find(k => isClose((k * now1 / gcd(now1, now2) + years) / (k * now2 / gcd(now1, now2) + years), (now1 + years) / (now2 + years))));
    }),
    q('Parent and Child', 'medium', AGES, r => {
        const [child, parent, ago, t1, t2] = r.until(() => { const c = r.int(8, 20), t1 = r.int(2, 4), ago = r.int(2, 7); return [c, c * t1, ago, t1, (c * t1 - ago) / (c - ago)]; }, v => Number.isInteger(v[4]) && v[4] !== v[3] && v[1] - v[0] >= 18 && v[1] < 70);
        return number(`A mother is ${t1} times as old as her child. ${ago} years ago, she was ${t2} times as old.\n\nHow old is the mother now?`, parent, 'years',
            `The child is x, the mother ${t1}x. ${t1}x − ${ago} = ${t2} · (x − ${ago}) gives ${t2 - t1}x = ${(t2 - 1) * ago}, so x = ${child}, and the mother is ${parent}.`, () => t1 * range(ago + 1, 100).find(c => t1 * c - ago === t2 * (c - ago)));
    }),
    q('The Sum of the Ages', 'easy', AGES, r => {
        const n = r.int(3, 5), years = r.int(3, 9), now = r.int(60, 150);
        return number(`The members of a family of ${n} are ${now} years old together.\n\nHow old will they be together in ${years} years, if nobody joins or leaves?`, now + n * years, 'years',
            `Each of them gets ${years} years older: ${now} + ${n} · ${years} = ${now + n * years}.`, () => { let all = now; for(let i = 0; i < years; i++) all += n; return all; });
    }),
    q('Three Sums of Ages', 'hard', AGES, r => {
        const [a, b, c] = r.until(() => [r.int(4, 30), r.int(4, 30), r.int(4, 30)], v => new Set(v).size === 3), [x, y, z] = r.sample(NAMES, 3);
        return number(`${x} and ${y} are ${a + b} years old together, ${y} and ${z} are ${b + c}, and ${x} and ${z} are ${a + c}.\n\nHow old is ${y}?`, b, 'years',
            `All three sums together count everyone twice: ${2 * (a + b + c)} / 2 = ${a + b + c} is the sum of all three. Without ${x} and ${z}, that is ${a + b + c} − ${a + c} = ${b}.`,
            () => range(1, 60).find(v => (a + b - v) + (b + c - v) === a + c));
    }),

    q('Two Kinds of Tea', 'medium', MIX, r => {
        const [low, high, mid] = r.until(() => [r.int(10, 40) * 5, r.int(10, 60) * 5, r.int(10, 60) * 5], ([a, b, m]) => a < m && m < b && Math.max(b - m, m - a) / gcd(b - m, m - a) < 10 && b - m !== m - a);
        return options(`Tea for ${low} rupees a kilo is mixed with tea for ${high} rupees a kilo. The mixture is worth ${mid} rupees a kilo.\n\nIn which ratio are the cheap and the expensive one?`, ratio(high - mid, mid - low),
            [ratio(mid - low, high - mid), ratio(low, high), ratio(high - mid, high - low), ratio(mid - low, high - low), '1 : 1', ratio(high, low)],
            `Each kilo of the cheap one is ${mid - low} below the mixture, and each of the expensive one ${high - mid} above. For these to be equal, the ratio is ${high - mid} : ${mid - low} = ${ratio(high - mid, mid - low)}.`,
            () => isClose(((high - mid) * low + (mid - low) * high) / (high - low), mid));
    }),
    q('Water for the Milk', 'medium', MIX, r => {
        const [milk, water, more, to] = r.until(() => { const m = r.int(3, 15) * 2, w = r.int(1, 10), add = r.int(1, 20); return [m, w, add, [m, w + add]]; }, ([m, w, , [a, b]]) => gcd(m, w) > 1 && a / gcd(a, b) < 8 && b / gcd(a, b) < 8 && w < m);
        return number(`${milk + water} liters of milk and water have the ratio ${ratio(milk, water)}.\n\nHow many liters of water have to be added to make it ${ratio(...to)}?`, more, 'liters',
            `There are ${milk} liters of milk and ${water} of water. The milk stays. For ${ratio(...to)}, there have to be ${water + more} liters of water, so ${more} more.`, () => range(1, 100).find(x => isClose(milk / (water + x), to[0] / to[1])));
    }),
    q('Taken Out and Filled Up', 'hard', MIX, r => {
        const total = r.pick([20, 40, 50, 80, 100]), out = r.pick([total / 10, total / 5, total / 4]), times = r.int(2, 3), left = total * (1 - out / total) ** times;
        return number(`A barrel has ${total} liters of juice. ${out} liters are taken out and replaced with water, and this is done ${times} times in all.\n\nHow much juice is left?`, left, 'liters',
            `Each time, ${round(100 - out / total * 100)}% of the juice stay: ${total} · ${round(1 - out / total, 3)}^${times} = ${round(left)}.`, () => { let juice = total; for(let i = 0; i < times; i++) juice -= juice / total * out; return juice; });
    }),
    q('Stronger Salt Water', 'medium', MIX, r => {
        const [liters, low, high, add, mid] = r.until(() => { const v = [r.int(2, 20), r.int(5, 20, 5), r.int(30, 60, 5), r.int(2, 20)]; return [...v, (v[0] * v[1] + v[3] * v[2]) / (v[0] + v[3])]; }, v => Number.isInteger(v[4]));
        return number(`${liters} kg of salt water with ${low}% salt are mixed with ${add} kg that have ${high}%.\n\nHow many percent of the mixture is salt?`, mid, '%',
            `The salt is ${round(liters * low / 100)} + ${round(add * high / 100)} = ${round((liters * low + add * high) / 100)} kg, in ${liters + add} kg of water with salt: ${mid}%.`, () => (liters * low / 100 + add * high / 100) / (liters + add) * 100);
    }),
    q('Chickens and Rabbits', 'easy', 'Equations', r => {
        const chickens = r.int(5, 40), rabbits = r.int(5, 40);
        return number(`A farm has chickens and rabbits, with ${chickens + rabbits} heads and ${2 * chickens + 4 * rabbits} legs.\n\nHow many rabbits are there?`, rabbits, 'rabbits',
            `If all were chickens, there would be ${2 * (chickens + rabbits)} legs. The other ${2 * rabbits} belong to rabbits, which have 2 more each: ${rabbits}.`, () => range(0, 80).find(x => 4 * x + 2 * (chickens + rabbits - x) === 2 * chickens + 4 * rabbits));
    }),
    q('Pens and Books', 'easy', 'Equations', r => {
        const [pen, book] = [r.int(5, 30), r.int(35, 120)], [a, b, c, d] = r.until(() => Array.from({ length: 4 }, () => r.int(2, 6)), ([a, b, c, d]) => a * d !== b * c && gcd(gcd(a, b), 9) === 1);
        const [first, second] = [a * pen + b * book, c * pen + d * book];
        return number(`${a} pens and ${b} books cost ${first} rupees. ${c} pens and ${d} books cost ${second} rupees.\n\nWhat does a book cost?`, book, 'rupees',
            `Take the first purchase ${c} times and the second ${a} times. Both have ${a * c} pens then, and differ by ${Math.abs(b * c - a * d)} ${Math.abs(b * c - a * d) === 1 ? 'book' : 'books'} and ${Math.abs(c * first - a * second)} rupees. So a book costs ${book}, and a pen ${pen}.`,
            () => range(1, 200).find(x => { const p = (first - b * x) / a; return p > 0 && isClose(c * p + d * x, second); }));
    })
];
