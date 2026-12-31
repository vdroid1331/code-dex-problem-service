// Questions about charts and tables. The page draws a ```chart block, and can also show it as a table
const { generator, NAMES, number, options, range, round, sum } = require('./write');

const q = generator('Aptitude');
const TAG = 'Data Interpretation';
const chart = data => `\`\`\`chart\n${JSON.stringify(data)}\n\`\`\``;
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(row => `| ${row.join(' | ')} |`).join('\n');
const YEARS = r => { const first = r.int(2015, 2021); return range(first, first + 5).map(String); };
const CITIES = ['Pune', 'Lagos', 'Lima', 'Oslo', 'Hanoi', 'Porto', 'Quito', 'Kyoto'];
const FRUITS = ['Apples', 'Bananas', 'Mangoes', 'Oranges', 'Grapes', 'Pears'];
const different = (r, count, min, max, step = 1) => r.sample(range(min, max, step), count);

module.exports = [
    q('Growth in One Year', 'easy', TAG, r => {
        const years = YEARS(r), [values, i] = r.until(() => { const v = different(r, 6, 20, 100, 5); return [v, r.int(1, 5)]; }, ([v, i]) => v[i] !== v[i - 1]), change = (values[i] / values[i - 1] - 1) * 100;
        return number(`${chart({ type: 'bar', title: 'Sales of a shop, in thousand rupees', labels: years, series: [{ name: 'Sales', values }] })}\n\nBy how many percent did the sales change from ${years[i - 1]} to ${years[i]}? Write a minus if they fell.`, change, '%',
            `They went from ${values[i - 1]} to ${values[i]}. The change is ${values[i] - values[i - 1]}, and ${values[i] - values[i - 1]} / ${values[i - 1]} = ${round(change)}%.`, () => values[i] * 100 / values[i - 1] - 100);
    }),
    q('The Average of the Bars', 'easy', TAG, r => {
        const years = YEARS(r), values = different(r, 6, 10, 90, 5);
        return number(`${chart({ type: 'bar', title: 'Visitors of a museum, in thousands', labels: years, series: [{ name: 'Visitors', values }] })}\n\nHow many visitors did it have on average, in thousands?`, sum(values) / 6, 'thousand', `(${values.join(' + ')}) / 6 = ${round(sum(values) / 6)}.`, () => values.reduce((mean, v, i) => mean + (v - mean) / (i + 1), 0));
    }),
    q('The Steepest Rise', 'easy', TAG, r => {
        const years = YEARS(r), values = r.until(() => different(r, 6, 10, 95, 5), v => { const d = v.slice(1).map((x, i) => x - v[i]).sort((a, b) => b - a); return d[0] > 0 && d[0] > d[1]; });
        const rises = values.slice(1).map((v, i) => v - values[i]), best = rises.indexOf(Math.max(...rises)), spans = years.slice(1).map((y, i) => `${years[i]} to ${y}`);
        return { description: `${chart({ type: 'line', title: 'Users of an app, in thousands', labels: years, series: [{ name: 'Users', values }] })}\n\nWhen did the number of users rise the most, in absolute numbers?`, question: { type: 'options', hasSeveral: false, isShuffled: false, options: spans.map((text, i) => ({ text, isRight: i === best })) },
            editorial: `The changes are ${rises.join(', ')}. The largest is ${rises[best]}, from ${spans[best]}.`, proof: () => rises.every((x, i) => i === best || values[i + 1] - values[i] < values[best + 1] - values[best]) };
    }),
    q('A Slice of the Budget', 'easy', TAG, r => {
        const labels = ['Rent', 'Food', 'Transport', 'School', 'Savings'], values = r.until(() => { const v = different(r, 4, 5, 40, 5); return [...v, 100 - sum(v)]; }, v => v[4] >= 5 && !v.slice(0, 4).includes(v[4])), all = r.int(4, 20) * 5000, i = r.int(0, 4);
        return number(`A family has ${all} rupees a month.\n\n${chart({ type: 'pie', title: 'Where the money goes', unit: '%', labels, series: [{ name: 'Share', values }] })}\n\nHow many rupees go to ${labels[i].toLowerCase()}?`, all * values[i] / 100, 'rupees', `${values[i]}% of ${all} are ${all * values[i] / 100}.`, () => all - sum(values.filter((_, j) => j !== i).map(v => all * v / 100)));
    }),
    q('The Angle of a Slice', 'medium', TAG, r => {
        const labels = r.sample(FRUITS, 4), values = r.until(() => { const v = Array.from({ length: 3 }, () => r.int(2, 30) * 5); return [...v, 360 - sum(v)]; }, v => v[3] >= 20 && new Set(v).size === 4), all = 360 * r.int(1, 5), i = r.int(0, 3);
        const tons = values.map(v => v * all / 360);
        return number(`A dealer sells these amounts of fruit, in kilos:\n\n${table(['Fruit', 'Kilos'], labels.map((l, j) => [l, tons[j]]))}\n\nIn a pie chart, how many degrees does the slice for ${labels[i].toLowerCase()} have?`, values[i], 'degrees',
            `All together are ${all} kg, and the whole circle has 360 degrees: ${tons[i]} / ${all} · 360 = ${values[i]}.`, () => 360 - sum(tons.filter((_, j) => j !== i).map(t => t / sum(tons) * 360)));
    }),
    q('Two Lines, One Gap', 'medium', TAG, r => {
        const years = YEARS(r), [a, b] = r.until(() => [different(r, 6, 30, 95, 5), different(r, 6, 10, 90, 5)], ([a, b]) => { const d = a.map((x, i) => Math.abs(x - b[i])).sort((x, y) => y - x); return d[0] > d[1]; });
        const gaps = a.map((x, i) => Math.abs(x - b[i])), best = gaps.indexOf(Math.max(...gaps));
        return { description: `${chart({ type: 'line', title: 'Income and costs, in thousand rupees', labels: years, series: [{ name: 'Income', values: a }, { name: 'Costs', values: b }] })}\n\nIn which year were income and costs the furthest apart?`, question: { type: 'options', hasSeveral: false, isShuffled: false, options: years.map((text, i) => ({ text, isRight: i === best })) },
            editorial: `The gaps are ${years.map((y, i) => `${gaps[i]} in ${y}`).join(', ')}.`, proof: () => gaps.filter(g => g >= gaps[best]).length === 1 };
    }),
    q('Profit in Percent of the Costs', 'medium', TAG, r => {
        const years = YEARS(r), costs = different(r, 6, 20, 80, 5), rates = different(r, 6, 10, 60, 5), income = costs.map((c, i) => round(c * (100 + rates[i]) / 100)), i = r.int(0, 5);
        return number(`${chart({ type: 'bar', title: 'Income and costs, in million rupees', labels: years, series: [{ name: 'Income', values: income }, { name: 'Costs', values: costs }] })}\n\nHow many percent of its costs did the company make as profit in ${years[i]}?`, rates[i], '%',
            `The profit was ${income[i]} − ${costs[i]} = ${round(income[i] - costs[i])}, and ${round(income[i] - costs[i])} / ${costs[i]} = ${rates[i]}%.`, () => income[i] / costs[i] * 100 - 100);
    }),
    q('Years Above the Average', 'easy', TAG, r => {
        const years = YEARS(r), values = r.until(() => different(r, 6, 20, 98, 2), v => !v.includes(sum(v) / 6)), mean = sum(values) / 6, over = years.filter((_, i) => values[i] > mean);
        return number(`${chart({ type: 'bar', title: 'Rice harvest, in tons', labels: years, series: [{ name: 'Harvest', values }] })}\n\nIn how many years was the harvest better than the average of all six?`, over.length, 'years', `The average is ${sum(values)} / 6 = ${round(mean)}. More than that were harvested in ${over.join(', ')}.`, () => values.filter(v => v * 6 > sum(values)).length);
    }),
    q('A Number Is Missing', 'medium', TAG, r => {
        const cities = r.sample(CITIES, 4), values = cities.map(() => different(r, 3, 12, 80)), [row, column] = [r.int(0, 3), r.int(0, 2)], months = ['January', 'February', 'March'];
        const totals = months.map((_, c) => sum(values.map(v => v[c])));
        return number(`${table(['Orders', ...months], [...cities.map((c, i) => [c, ...values[i].map((v, j) => i === row && j === column ? '?' : v)]), ['**All**', ...totals]])}\n\nWhich number is missing?`, values[row][column], 'orders',
            `The column has to add up to ${totals[column]}. The others in it are ${sum(values.filter((_, i) => i !== row).map(v => v[column]))}, so ${values[row][column]} are missing.`, () => range(0, 200).find(x => x + sum(values.filter((_, i) => i !== row).map(v => v[column])) === totals[column]));
    }),
    q('The Best on Average', 'medium', TAG, r => {
        const people = r.sample(NAMES, 4), subjects = ['Maths', 'Physics', 'English'], marks = r.until(() => people.map(() => Array.from({ length: 3 }, () => r.int(35, 98))), m => { const s = m.map(sum).sort((a, b) => b - a); return s[0] > s[1]; }), best = marks.map(sum).indexOf(Math.max(...marks.map(sum)));
        return options(`${table(['Marks', ...subjects], people.map((p, i) => [p, ...marks[i]]))}\n\nWho has the best average?`, people[best], people.filter((_, i) => i !== best), `All have three marks, so the sums are enough: ${people.map((p, i) => `${p} ${sum(marks[i])}`).join(', ')}.`, () => marks.every((m, i) => i === best || sum(m) / 3 < sum(marks[best]) / 3));
    }),
    q('Marks That Count More', 'medium', TAG, r => {
        const subjects = ['Project', 'Test', 'Homework'], weights = r.pick([[50, 30, 20], [40, 40, 20], [60, 30, 10], [40, 50, 10]]), marks = different(r, 3, 40, 100, 5);
        return number(`${table(['Part', 'Marks of 100', 'Weight'], subjects.map((s, i) => [s, marks[i], `${weights[i]}%`]))}\n\nWhat is the final mark?`, sum(marks.map((m, i) => m * weights[i])) / 100, 'marks', `${marks.map((m, i) => `${m} · ${weights[i] / 100}`).join(' + ')} = ${round(sum(marks.map((m, i) => m * weights[i])) / 100)}.`,
            () => { const all = marks.flatMap((m, i) => Array(weights[i]).fill(m)); return sum(all) / all.length; });
    }),
    q('Shares of Two Years', 'hard', TAG, r => {
        const labels = r.sample(FRUITS, 4), make = () => { const v = different(r, 3, 10, 40, 5); return [...v, 100 - sum(v)]; }, [a, b] = [0, 1].map(() => r.until(make, v => v[3] >= 5 && !v.slice(0, 3).includes(v[3]))), [t1, t2] = r.until(() => [r.int(2, 9) * 100, r.int(2, 9) * 100], ([x, y]) => x !== y), i = r.int(0, 3);
        const [x, y] = [t1 * a[i] / 100, t2 * b[i] / 100];
        return number(`${chart({ type: 'bar', title: 'What a farm sells, in percent of the year', unit: '%', labels, series: [{ name: `First year (${t1} tons)`, values: a }, { name: `Second year (${t2} tons)`, values: b }] })}\n\nHow many tons of ${labels[i].toLowerCase()} did it sell more in the second year? Write a minus if it was less.`, y - x, 'tons',
            `First ${a[i]}% of ${t1} = ${x} tons, then ${b[i]}% of ${t2} = ${y} tons. The difference is ${round(y - x)}. The percentages alone can't be compared, because the years have different sums.`, () => b[i] * t2 / 100 - a[i] * t1 / 100);
    }),
    q('How Long Until It Is Reached', 'hard', TAG, r => {
        const years = YEARS(r).slice(0, 5), step = r.int(3, 12), first = r.int(10, 60), values = years.map((_, i) => first + i * step), goal = values[4] + step * r.int(3, 9);
        return number(`${chart({ type: 'line', title: 'Members of a club', labels: years, series: [{ name: 'Members', values }] })}\n\nIf it goes on like this, in which year does the club have ${goal} members?`, Number(years[4]) + (goal - values[4]) / step, '',
            `It gets ${step} new members every year. From ${values[4]} to ${goal} are ${goal - values[4]}, which takes ${(goal - values[4]) / step} years.`, () => { let [y, m] = [Number(years[0]), first]; while(m < goal) { m += step; y++; } return y; });
    }),
    q('Price Times Amount', 'medium', TAG, r => {
        const labels = r.sample(FRUITS, 4), kilos = different(r, 4, 20, 90, 5), prices = different(r, 4, 20, 150, 10), money = labels.map((_, i) => kilos[i] * prices[i]);
        if(new Set(money).size < 4) kilos[money.indexOf(Math.max(...money))] += 1;
        const real = labels.map((_, i) => kilos[i] * prices[i]), best = real.indexOf(Math.max(...real));
        return options(`${chart({ type: 'bar', title: 'Sold on one day, in kilos', labels, series: [{ name: 'Kilos', values: kilos }] })}\n\n${table(['Fruit', 'Rupees per kilo'], labels.map((l, i) => [l, prices[i]]))}\n\nWhich fruit brought the most money?`, labels[best], labels.filter((_, i) => i !== best),
            `${labels.map((l, i) => `${l}: ${kilos[i]} · ${prices[i]} = ${real[i]}`).join('. ')}.`, () => real.filter(x => x >= real[best]).length === 1);
    })
];
