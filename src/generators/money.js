// Percentages, profit and interest
const { generator, isClose, NAMES, number, options, range, round } = require('./write');

const q = generator('Aptitude');
const [PERCENT, PROFIT, INTEREST] = ['Percentages', 'Profit and Loss', 'Interest'];
/** The first number of the list for which `fits` is true. The slow, but simple way to find an answer. */
const search = (list, fits) => list.find(fits);

module.exports = [
    q('The Rest of the Class', 'easy', PERCENT, r => {
        const share = r.int(20, 80, 5), total = r.int(2, 30) * 20;
        return number(`${share}% of the ${total} students of a school are girls.\n\nHow many boys are there?`, total * (100 - share) / 100, 'boys',
            `${100 - share}% are boys: ${total} · ${(100 - share) / 100} = ${total * (100 - share) / 100}.`, () => total - total * share / 100);
    }),
    q('First Up, Then Down', 'easy', PERCENT, r => {
        const up = r.int(10, 60, 10), down = r.int(10, 50, 10);
        const net = round((1 + up / 100) * (1 - down / 100) * 100 - 100);
        return number(`A price goes up by ${up}%, and then down by ${down}%.\n\nBy how many percent has it changed in all? Write a minus if it went down.`, net, '%',
            `Multiply the factors: ${1 + up / 100} · ${round(1 - down / 100)} = ${round((100 + net) / 100, 4)}, which is ${net}%. The second change is taken from the new price, so the two can't just be added.`,
            () => { const start = 5000; const high = start + start * up / 100; return (high - high * down / 100 - start) / start * 100; });
    }),
    q('Back to the Old Price', 'medium', PERCENT, r => {
        const [down, up] = r.pick([[20, 25], [50, 100], [75, 300], [60, 150], [10, 100 / 9], [30, 300 / 7], [40, 200 / 3], [25, 100 / 3], [36, 56.25]]);
        return number(`A price was cut by ${down}%.\n\nBy how many percent does it have to rise to be what it was?`, up, '%',
            `Of 100, ${100 - down} are left. The missing ${down} are ${down} / ${100 - down} = ${round(up)}% of these ${100 - down}.`, () => 100 / ((100 - down) / 100) - 100);
    }),
    q('Before the Raise', 'easy', PERCENT, r => {
        const before = r.int(20, 90) * 500, raise = r.int(4, 40, 4);
        const after = before * (100 + raise) / 100;
        return number(`After a raise of ${raise}%, ${r.pick(NAMES)} earns ${after} rupees a month.\n\nHow much was it before?`, before, 'rupees',
            `${after} is ${100 + raise}% of the old pay: ${after} / ${(100 + raise) / 100} = ${before}. Taking ${raise}% off the new pay would be wrong, because the ${raise}% were of the old one.`,
            () => search(range(500, 60000, 500), x => isClose(x + x * raise / 100, after)));
    }),
    q('Passed and Failed', 'medium', PERCENT, r => {
        const boys = r.int(30, 60, 10), passedBoys = r.int(50, 90, 10), passedGirls = r.until(() => r.int(50, 90, 10), x => x !== passedBoys);
        const share = (boys * passedBoys + (100 - boys) * passedGirls) / 100;
        return number(`${boys}% of those in an exam are boys, the others are girls. ${passedBoys}% of the boys and ${passedGirls}% of the girls pass.\n\nHow many percent of all pass?`, share, '%',
            `Of 100, ${boys} are boys, and ${boys * passedBoys / 100} of them pass. Of the ${100 - boys} girls, ${(100 - boys) * passedGirls / 100} pass. Together, that is ${share}.`,
            () => { const n = 1000; return (n * boys / 100 * passedBoys / 100 + n * (100 - boys) / 100 * passedGirls / 100) / n * 100; });
    }),
    q('An Election with Two Candidates', 'medium', PERCENT, r => {
        const share = r.int(52, 70, 2), total = r.int(10, 90) * 100, lead = total * (2 * share - 100) / 100;
        return number(`Two people stand in an election. The winner gets ${share}% of the votes, and has ${lead} more than the other.\n\nHow many votes were there?`, total, 'votes',
            `The other one gets ${100 - share}%, so the lead is ${2 * share - 100}% of all votes: ${lead} / ${round((2 * share - 100) / 100)} = ${total}.`,
            () => search(range(100, 9000, 100), x => isClose(x * share / 100 - x * (100 - share) / 100, lead)));
    }),
    q('Buy Less for the Same Money', 'medium', PERCENT, r => {
        const [up, less] = r.pick([[25, 20], [100, 50], [60, 37.5], [50, 100 / 3], [20, 50 / 3], [10, 100 / 11], [30, 300 / 13]]);
        return number(`Rice gets ${up}% more expensive. A family doesn't want to spend more than before.\n\nBy how many percent does it have to buy less?`, less, '%',
            `For the same money they get 1 / ${1 + up / 100} of the old amount. That is ${up} / ${100 + up} = ${round(less)}% less.`, () => (1 - 100 / (100 + up)) * 100);
    }),
    q('What Is Left of the Pay', 'medium', PERCENT, r => {
        const rent = r.int(20, 40, 10), food = r.int(20, 50, 10), pay = r.int(3, 12) * 10000;
        const left = pay * (100 - rent) * (100 - food) / 10000;
        return number(`${r.pick(NAMES)} spends ${rent}% of a month's pay on rent, and ${food}% of the rest on food. ${left} rupees are left.\n\nHow much is the pay?`, pay, 'rupees',
            `After the rent, ${100 - rent}% are left, and ${100 - food}% of that after the food: ${(100 - rent) / 100} · ${(100 - food) / 100} = ${round((100 - rent) * (100 - food) / 10000, 4)} of the pay. ${left} / ${round((100 - rent) * (100 - food) / 10000, 4)} = ${pay}.`,
            () => search(range(10000, 120000, 10000), x => { const rest = x - x * rent / 100; return isClose(rest - rest * food / 100, left); }));
    }),
    q('Less Every Year', 'easy', PERCENT, r => {
        const loss = r.pick([10, 20, 30, 40]), years = r.int(2, 3), price = r.int(2, 20) * 10000;
        const value = price * ((100 - loss) / 100) ** years;
        return number(`A machine costs ${price} rupees. Every year it loses ${loss}% of the value it has at that time.\n\nWhat is it worth after ${years} years?`, value, 'rupees',
            `Each year, ${100 - loss}% are left: ${price} · ${round(1 - loss / 100)}^${years} = ${round(value)}.`, () => { let v = price; for(let i = 0; i < years; i++) v -= v * loss / 100; return v; });
    }),
    q('More Water in the Fruit', 'hard', PERCENT, r => {
        const [fresh, dry, dried] = r.until(() => [r.int(80, 95, 5), r.int(10, 30, 5), r.int(2, 20)], ([a, b, kg]) => Number.isInteger(kg * (100 - b) / (100 - a)));
        const kilos = dried * (100 - dry) / (100 - fresh);
        return number(`Fresh grapes are ${fresh}% water, dried ones ${dry}%.\n\nHow many kilos of fresh grapes make ${dried} kg of dried ones?`, kilos, 'kg',
            `Only water goes away. What is not water stays: ${dried} · ${(100 - dry) / 100} = ${round(dried * (100 - dry) / 100)} kg. In fresh grapes that is ${100 - fresh}%, so ${round(dried * (100 - dry) / 100)} / ${round((100 - fresh) / 100)} = ${kilos} kg.`,
            () => search(range(1, 500), x => isClose(x * (100 - fresh), dried * (100 - dry))));
    }),

    q('Bought and Sold', 'easy', PROFIT, r => {
        const cost = r.int(4, 40) * 50, percent = r.until(() => r.int(-30, 60, 5), x => x !== 0), price = cost * (100 + percent) / 100;
        return number(`A shop buys a lamp for ${cost} rupees and sells it for ${price}.\n\nHow many percent of what it paid is the profit? Write a minus for a loss.`, percent, '%',
            `The difference is ${round(price - cost)} rupees, and ${round(price - cost)} / ${cost} = ${percent}%.`, () => price / cost * 100 - 100);
    }),
    q('The Price on the Tag', 'medium', PROFIT, r => {
        const [cost, profit, discount, tag] = r.until(() => { const c = r.int(4, 60) * 50, p = r.int(5, 60, 5), d = r.int(5, 50, 5); return [c, p, d, c * (100 + p) / (100 - d)]; }, ([, , , tag]) => Number.isInteger(tag));
        return number(`A bag costs a shop ${cost} rupees. It gives ${discount}% off the price on the tag, and still wants a profit of ${profit}%.\n\nWhich price has to be on the tag?`, tag, 'rupees',
            `It has to get ${cost} · ${1 + profit / 100} = ${round(cost * (1 + profit / 100))}. That is ${100 - discount}% of the price on the tag, which is ${round(cost * (1 + profit / 100))} / ${round(1 - discount / 100)} = ${tag}.`,
            () => search(range(1, 20000), x => isClose(x - x * discount / 100, cost + cost * profit / 100)));
    }),
    q('Two Discounts in One', 'easy', PROFIT, r => {
        const a = r.int(10, 50, 10), b = r.int(5, 40, 5), one = 100 - (100 - a) * (100 - b) / 100;
        return options(`A shop takes ${a}% off, and then another ${b}% off the new price.\n\nWhich single discount is the same?`, `${one}%`, [`${a + b}%`, `${round(one - 1)}%`, `${round(a + b - 1)}%`, `${round((a + b) / 2)}%`, `${round(one + 3)}%`],
            `${100 - a}% are left, and then ${100 - b}% of these: ${round((100 - a) * (100 - b) / 100)}%. So ${one}% are gone. It is less than ${a} + ${b}, because the second discount is off a smaller price.`,
            () => { const p = 700, first = p - p * a / 100; return isClose((p - (first - first * b / 100)) / p * 100, one); });
    }),
    q('Same Price, One Gain, One Loss', 'hard', PROFIT, r => {
        const p = r.pick([10, 20, 25, 30, 40, 50]);
        return number(`Two phones are sold for the same price. One brings a profit of ${p}%, the other a loss of ${p}%.\n\nHow many percent is the loss on both together?`, p * p / 100, '%',
            `Take ${100 * 100 - p * p} rupees as the price of each. The first one cost ${100 * 100 - p * p} / ${1 + p / 100} = ${100 * (100 - p)}, the other ${100 * (100 + p)}. Together they cost 20000 and bring ${2 * (10000 - p * p)}: ${p * p / 100}% less. It is always a loss, of p² / 100 percent.`,
            () => { const price = 1200, cost = price / (1 + p / 100) + price / (1 - p / 100); return (cost - 2 * price) / cost * 100; });
    }),
    q('As Much as Some Others Cost', 'medium', PROFIT, r => {
        const [bought, sold] = r.until(() => [r.int(6, 40), r.int(5, 30)], ([a, b]) => a > b && a <= 2 * b && Number.isInteger((a - b) / b * 100));
        return number(`${sold} pens are sold for as much as ${bought} pens cost.\n\nHow many percent is the profit?`, (bought - sold) / sold * 100, '%',
            `Let a pen cost 1 rupee. Then ${sold} pens cost ${sold} rupees and bring ${bought}. The profit is ${bought - sold} / ${sold} = ${(bought - sold) / sold * 100}%.`, () => { const cost = 30, price = bought * cost / sold; return (price / cost - 1) * 100; });
    }),
    q('A Scale That Lies', 'medium', PROFIT, r => {
        const grams = r.pick([800, 900, 950, 750, 850, 960]);
        return number(`A dealer sells rice at the price it was bought for, but gives ${grams} g instead of each kilo.\n\nHow many percent is the profit?`, (1000 - grams) / grams * 100, '%',
            `The dealer pays for ${grams} g and gets the money for 1000 g: a profit of ${1000 - grams} / ${grams} = ${round((1000 - grams) / grams * 100)}%. It is not ${(1000 - grams) / 10}%, because a profit is compared with what was paid.`,
            () => { const perGram = 0.04; return (1000 * perGram - grams * perGram) / (grams * perGram) * 100; });
    }),
    q('How Many Have to Be Sold', 'medium', PROFIT, r => {
        const fixed = r.int(4, 40) * 1000, cost = r.int(2, 10) * 10, margin = r.pick([10, 20, 25, 40, 50]);
        return number(`A stand at a fair costs ${fixed} rupees for the day. Each T-shirt costs ${cost} rupees and is sold for ${cost + margin}.\n\nHow many T-shirts have to be sold so that no money is lost?`, fixed / margin, 'T-shirts',
            `Each T-shirt brings ${cost + margin} − ${cost} = ${margin} rupees towards the stand: ${fixed} / ${margin} = ${fixed / margin}.`, () => search(range(1, 5000), n => n * (cost + margin) >= fixed + n * cost));
    }),
    q('Good Eggs and Broken Eggs', 'medium', PROFIT, r => {
        const [eggs, price, broken, profit] = r.until(() => [r.int(5, 40) * 20, r.int(4, 8), r.int(5, 25, 5), r.int(10, 50, 5)], ([n, p, b, g]) => { const x = p * (100 + g) / (100 - b); return Number.isInteger(x * 2) && Number.isInteger(n * b / 100); });
        const each = price * (100 + profit) / (100 - broken);
        return number(`A shop buys ${eggs} eggs for ${price} rupees each. ${broken}% of them are broken and can't be sold.\n\nWhat must the others cost, each, for a profit of ${profit}%?`, each, 'rupees',
            `The eggs cost ${eggs * price} rupees and have to bring ${round(eggs * price * (1 + profit / 100))}. ${eggs - eggs * broken / 100} eggs are left, so each costs ${round(each)}.`,
            () => eggs * price * (1 + profit / 100) / (eggs - eggs * broken / 100));
    }),

    q('Years at Simple Interest', 'easy', INTEREST, r => {
        const money = r.int(2, 40) * 500, rate = r.int(4, 12), years = r.int(2, 8), interest = money * rate * years / 100;
        return number(`${r.pick(NAMES)} lends ${money} rupees at ${rate}% simple interest a year.\n\nAfter how many years is the interest ${interest} rupees?`, years, 'years',
            `Each year brings ${money} · ${rate / 100} = ${money * rate / 100} rupees, and ${interest} / ${money * rate / 100} = ${years}.`, () => search(range(1, 50), y => isClose(money * rate / 100 * y, interest)));
    }),
    q('Many Times the Money', 'medium', INTEREST, r => {
        const [times, years, more] = r.until(() => [r.int(2, 3), r.int(4, 20), r.int(3, 7)], ([a, , b]) => b > a && Number.isInteger((b - 1) / (a - 1)));
        return number(`At simple interest, some money becomes ${times} times as much in ${years} years.\n\nIn how many years does it become ${more} times as much?`, years * (more - 1) / (times - 1), 'years',
            `For ${times} times, the interest has to be ${times - 1} times the money, which takes ${years} years. For ${more} times it has to be ${more - 1} times the money: ${years} · ${(more - 1) / (times - 1)} = ${years * (more - 1) / (times - 1)} years.`,
            () => { const rate = (times - 1) / years; return (more - 1) / rate; });
    }),
    q('Interest on the Interest', 'medium', INTEREST, r => {
        const rate = r.pick([5, 10, 20, 4]), money = r.int(2, 50) * 1000, years = r.int(2, 3), all = money * (1 + rate / 100) ** years - money;
        return number(`A bank pays ${rate}% interest a year, and adds it to the account each year.\n\nHow much interest do ${money} rupees bring in ${years} years?`, all, 'rupees',
            `${money} · ${1 + rate / 100}^${years} = ${round(all + money)}, which is ${round(all)} more than at the start.`, () => { let account = money; for(let i = 0; i < years; i++) account += account * rate / 100; return account - money; });
    }),
    q('Simple or Compound', 'hard', INTEREST, r => {
        const rate = r.pick([5, 10, 20, 4, 8]), money = r.int(1, 40) * 1250, more = money * rate * rate / 10000;
        return number(`For the same money at ${rate}% a year, compound interest over two years is ${round(more)} rupees more than simple interest.\n\nHow much money is it?`, money, 'rupees',
            `The difference is the interest on the interest of the first year: the money · ${rate / 100} · ${rate / 100}. So the money is ${round(more)} / ${round(rate * rate / 10000, 4)} = ${money}.`,
            () => search(range(1250, 50000, 1250), x => isClose(round(x * (1 + rate / 100) ** 2 - x - 2 * x * rate / 100, 6), more)));
    }),
    q('Two Accounts', 'hard', INTEREST, r => {
        const [low, high] = r.pick([[4, 6], [5, 8], [6, 10], [5, 9], [3, 7]]), total = r.int(5, 40) * 1000, first = r.int(1, total / 1000 - 1) * 1000;
        const interest = (first * low + (total - first) * high) / 100;
        return number(`${r.pick(NAMES)} puts ${total} rupees into two accounts, one with ${low}% and one with ${high}% interest a year. After a year, both together bring ${interest} rupees.\n\nHow much is in the account with ${low}%?`, first, 'rupees',
            `If everything had ${high}%, it would be ${total * high / 100}, which is ${round(total * high / 100 - interest)} more. Each rupee in the other account brings ${round((high - low) / 100)} less, so there are ${round(total * high / 100 - interest)} / ${round((high - low) / 100)} = ${first} rupees in it.`,
            () => search(range(0, total, 500), x => isClose(x * low / 100 + (total - x) * high / 100, interest)));
    })
];
