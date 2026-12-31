// Work, speed, clocks and calendars
const { gcd, generator, isClose, lcm, NAMES, number, options, range, round, sorted } = require('./write');

const q = generator('Aptitude');
const [WORK, SPEED, CLOCKS] = ['Work and Time', 'Speed and Time', 'Clocks'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = value => String(value).padStart(2, '0');
/** Goes on in small steps until something is reached. The slow, but simple way to find a time. */
const simulate = (rate, target, step = 1 / 5040) => { let [done, steps] = [0, 0]; while(done < target - 1e-9) { done += rate(steps * step) * step; steps++; } return steps * step; };

module.exports = [
    q('Working Together', 'easy', WORK, r => {
        const [a, b] = r.until(() => [r.int(3, 40), r.int(3, 40)], ([a, b]) => a !== b && Number.isInteger(a * b / (a + b))), [x, y] = r.sample(NAMES, 2);
        return number(`${x} needs ${a} hours to paint a room, and ${y} needs ${b}.\n\nHow many hours do they need together?`, a * b / (a + b), 'hours',
            `In an hour they paint 1/${a} + 1/${b} of the room, which is 1/${a * b / (a + b)}.`, () => simulate(() => 1 / a + 1 / b, 1));
    }),
    q('One Leaves Early', 'medium', WORK, r => {
        const [a, b, t, rest] = r.until(() => { const a = r.int(6, 40), b = r.int(6, 40), t = r.int(2, 10); return [a, b, t, (1 - t / a - t / b) * b]; }, v => v[0] !== v[1] && v[3] > 0.5 && isClose(v[3], Math.round(v[3])));
        const [x, y] = r.sample(NAMES, 2);
        return number(`${x} can do a job in ${a} days, and ${y} in ${b}. They work together for ${t} days. Then ${x} leaves.\n\nHow many more days does ${y} need for the rest?`, rest, 'days',
            `Together they do ${t}/${a} + ${t}/${b} of the job. What is left is ${Math.round(rest)}/${b}, and ${y} does 1/${b} a day: ${Math.round(rest)} days.`, () => simulate(time => 1 / b + (time < t - 1e-9 ? 1 / a : 0), 1, 1 / 120) - t);
    }),
    q('Two Pipes and a Leak', 'medium', WORK, r => {
        const [a, b, c, time] = r.until(() => { const a = r.int(2, 20), b = r.int(2, 20), c = r.int(6, 40); return [a, b, c, 1 / (1 / a + 1 / b - 1 / c)]; }, v => v[0] !== v[1] && v[3] > 0 && v[3] < 60 && isClose(v[3], Math.round(v[3])));
        return number(`One pipe fills a tank in ${a} hours, another one in ${b}. A leak would empty the full tank in ${c} hours.\n\nHow many hours does it take to fill the tank if all three are open?`, time, 'hours',
            `In an hour, 1/${a} + 1/${b} − 1/${c} = 1/${Math.round(time)} of the tank is filled.`, () => simulate(() => 1 / a + 1 / b - 1 / c, 1));
    }),
    q('Day by Day in Turns', 'hard', WORK, r => {
        const [a, b] = r.until(() => [r.int(4, 24), r.int(4, 24)], ([a, b]) => { const l = lcm(a, b); const rest = l % (l / a + l / b); return a !== b && (rest === 0 || rest === l / a); }), [x, y] = r.sample(NAMES, 2);
        let [done, days] = [0, 0];
        const all = lcm(a, b);
        while(done < all) { done += days % 2 === 0 ? all / a : all / b; days++; }
        return number(`${x} can do a job in ${a} days, ${y} in ${b}. They take turns: ${x} works on the first day, ${y} on the second, and so on.\n\nAfter how many days is it done?`, days, 'days',
            `Cut the job into ${all} parts: ${x} does ${all / a} a day, ${y} ${all / b}. Two days bring ${all / a + all / b} parts. ${Math.floor(all / (all / a + all / b))} such pairs bring ${Math.floor(all / (all / a + all / b)) * (all / a + all / b)}${all % (all / a + all / b) === 0 ? ', which is all' : `, and ${x} does the last ${all % (all / a + all / b)} on one more day`}: ${days} days.`,
            () => { const pair = 1 / a + 1 / b, pairs = Math.floor(1 / pair + 1e-9), rest = 1 - pairs * pair; return 2 * pairs + (rest > 1e-9 ? rest * a : 0); });
    }),
    q('Twice as Fast', 'medium', WORK, r => {
        const times = r.int(2, 5), unit = r.int(2, 12), [x, y] = r.sample(NAMES, 2), slow = unit * (times + 1);
        return number(`${x} works ${times} times as fast as ${y}. Together they need ${times * unit} days for a job.\n\nHow many days does ${x} need alone?`, slow, 'days',
            `When ${y} does 1 part, ${x} does ${times}. So ${x} does ${times} of ${times + 1} parts, and alone needs ${times * unit} · ${times + 1}/${times} = ${slow} days.`,
            () => range(1, 500).find(d => isClose(1 / d + 1 / (times * d), 1 / (times * unit))));
    }),
    q('Three Pairs of Workers', 'hard', WORK, r => {
        const [ab, bc, ca, all] = r.until(() => { const v = [r.int(4, 40), r.int(4, 40), r.int(4, 40)]; return [...v, 2 / (1 / v[0] + 1 / v[1] + 1 / v[2])]; },
            v => isClose(v[3], Math.round(v[3])) && new Set(v).size === 4 && 1 / v[0] + 1 / v[1] > 1 / v[2] && 1 / v[1] + 1 / v[2] > 1 / v[0] && 1 / v[0] + 1 / v[2] > 1 / v[1]);
        const [x, y, z] = r.sample(NAMES, 3);
        return number(`${x} and ${y} can do a job in ${ab} days, ${y} and ${z} in ${bc}, and ${x} and ${z} in ${ca}.\n\nHow many days do all three need together?`, all, 'days',
            `Add what each pair does in a day: 1/${ab} + 1/${bc} + 1/${ca} = 2/${Math.round(all)}. This counts everyone twice, so all three do 1/${Math.round(all)} a day.`,
            () => { const [p, s, t] = [1 / ab, 1 / bc, 1 / ca], X = (p + t - s) / 2; return 1 / (X + (p - X) + (t - X)); });
    }),

    q('There and Back Again', 'medium', SPEED, r => {
        const [a, b] = r.until(() => [r.int(4, 20) * 5, r.int(4, 20) * 5], ([a, b]) => a !== b && Number.isInteger(2 * a * b / (a + b)));
        return number(`A car goes to a town at ${a} km/h, and comes back on the same road at ${b} km/h.\n\nWhat is its average speed?`, 2 * a * b / (a + b), 'km/h',
            `Take ${lcm(a, b)} km each way: ${lcm(a, b) / a} and ${lcm(a, b) / b} hours. ${2 * lcm(a, b)} km in ${lcm(a, b) / a + lcm(a, b) / b} hours are ${2 * a * b / (a + b)} km/h. It is less than ${(a + b) / 2}, because more time is spent at the lower speed.`,
            () => { const way = 77; return 2 * way / (way / a + way / b); });
    }),
    q('A Train and a Platform', 'easy', SPEED, r => {
        const [mps, train, time] = r.until(() => [r.pick([10, 15, 20, 25, 30]), r.int(10, 40) * 10, r.int(12, 50)], ([v, l, t]) => v * t - l >= 60 && v * t - l <= 900);
        return number(`A train is ${train} m long and goes ${mps * 3.6} km/h. It passes a platform in ${time} seconds.\n\nHow long is the platform?`, mps * time - train, 'm',
            `${mps * 3.6} km/h are ${mps} meters per second. In ${time} seconds that is ${mps * time} m, which is the platform and the train: ${mps * time} − ${train} = ${mps * time - train}.`,
            () => range(1, 1500).find(l => isClose((l + train) / 1000 / (mps * 3.6) * 3600, time)));
    }),
    q('Two Trains Pass Each Other', 'medium', SPEED, r => {
        const [a, b, v, w, time] = r.until(() => { const a = r.int(8, 40) * 10, b = r.int(8, 40) * 10, v = r.pick([10, 15, 20, 25]), w = r.pick([10, 15, 20, 25]); return [a, b, v, w, (a + b) / (v + w)]; }, x => Number.isInteger(x[4]));
        return number(`Two trains go towards each other on parallel tracks. One is ${a} m long and goes ${v * 3.6} km/h, the other is ${b} m long and goes ${w * 3.6} km/h.\n\nHow many seconds does it take from when they meet until they have passed each other?`, time, 'seconds',
            `Together they go ${v} + ${w} = ${v + w} meters per second, and the way is both lengths: ${a + b} / ${v + w} = ${time}.`,
            () => { let gap = 0, t = 0; while(gap < a + b) { gap += v + w; t++; } return t; });
    }),
    q('A Fast Train Behind a Slow One', 'medium', SPEED, r => {
        const [a, b, v, w, time] = r.until(() => { const a = r.int(8, 40) * 10, b = r.int(8, 40) * 10, v = r.pick([20, 25, 30]), w = r.pick([10, 15, 20]); return [a, b, v, w, (a + b) / (v - w)]; }, x => x[2] > x[3] && Number.isInteger(x[4]));
        return number(`A train of ${a} m goes ${v * 3.6} km/h. On the track next to it, a train of ${b} m goes ${w * 3.6} km/h in the same direction.\n\nHow many seconds does the fast one need to pass the slow one completely?`, time, 'seconds',
            `It gains ${v} − ${w} = ${v - w} meters each second, and has to gain both lengths: ${a + b} / ${v - w} = ${time}.`, () => { let [front, tail, t] = [0, b, 0]; while(front - a < tail) { front += v; tail += w; t++; } return t; });
    }),
    q('A Head Start', 'easy', SPEED, r => {
        const [slow, fast, head] = r.until(() => [r.int(3, 12) * 5, r.int(6, 24) * 5, r.int(1, 4)], ([s, f, h]) => f > s && Number.isInteger(s * h / (f - s)));
        return number(`A truck leaves a town at ${slow} km/h. ${head} ${head === 1 ? 'hour' : 'hours'} later, a car follows it at ${fast} km/h.\n\nHow many hours does the car need to reach the truck?`, slow * head / (fast - slow), 'hours',
            `The truck is ${slow * head} km ahead, and the car gains ${fast - slow} km each hour: ${slow * head} / ${fast - slow} = ${slow * head / (fast - slow)}.`, () => range(1, 100).find(t => fast * t === slow * (t + head)));
    }),
    q('Two Cars Meet', 'easy', SPEED, r => {
        const a = r.int(6, 20) * 5, b = r.int(6, 20) * 5, t = r.int(2, 8);
        return number(`Two towns are ${(a + b) * t} km apart. A car leaves each of them at the same time, towards the other, at ${a} and ${b} km/h.\n\nHow many kilometers has the first one gone when they meet?`, a * t, 'km',
            `They get ${a + b} km closer each hour, and meet after ${(a + b) * t} / ${a + b} = ${t} hours. By then the first one has gone ${a} · ${t} = ${a * t} km.`, () => (a + b) * t * (a / (a + b)));
    }),
    q('Too Late and Too Early', 'hard', SPEED, r => {
        const [v, w, late, early, km] = r.until(() => { const v = r.int(3, 12), w = r.int(4, 16), l = r.int(1, 10) * 2, e = r.int(1, 10) * 2; return [v, w, l, e, (l + e) / 60 / (1 / v - 1 / w)]; }, x => x[1] > x[0] && Number.isInteger(round(x[4], 6)) && x[4] <= 40);
        const name = r.pick(NAMES);
        return number(`At ${v} km/h, ${name} comes to work ${late} minutes late. At ${w} km/h, ${name} is there ${early} minutes too early.\n\nHow long is the way?`, km, 'km',
            `Between the two are ${late + early} minutes. The times for x km differ by x/${v} − x/${w} hours, and that is ${late + early}/60. So x = ${round(km)}.`, () => range(1, 60).find(x => isClose(x / v * 60 - late, x / w * 60 + early)));
    }),
    q('A Train That Stops', 'medium', SPEED, r => {
        const [full, stops] = r.until(() => [r.int(8, 24) * 5, r.int(1, 10) * 3], ([f, s]) => Number.isInteger(f * (60 - s) / 60));
        return number(`Without its stops, a bus would go ${full} km/h on average. With them, it is ${full * (60 - stops) / 60} km/h.\n\nHow many minutes of each hour does it stand?`, stops, 'minutes',
            `In an hour it goes ${full * stops / 60} km less. At ${full} km/h, that takes ${full * stops / 60} / ${full} of an hour, which is ${stops} minutes.`, () => 60 - full * (60 - stops) / 60 / (full / 60));
    }),
    q('How Fast Is the Boat', 'easy', SPEED, r => {
        const boat = r.int(8, 30), river = r.int(1, 7), t = r.int(2, 5);
        return number(`A boat goes ${(boat + river) * t} km down a river in ${t} hours. Up the river, it goes only ${(boat - river) * t} km in the same time.\n\nHow fast is the boat in still water?`, boat, 'km/h',
            `Down it goes ${boat + river} km/h, up ${boat - river} km/h. The river adds its speed once and takes it away once, so the boat has the middle of both: ${boat} km/h.`, () => range(1, 60).find(b => { const s = (boat + river) - b; return b - s === boat - river; }));
    }),
    q('A Trip up and down the River', 'hard', SPEED, r => {
        const [boat, river, way, time] = r.until(() => { const b = r.int(5, 20), s = r.int(1, 6), d = r.int(6, 90); return [b, s, d, d / (b + s) + d / (b - s)]; }, v => v[0] > v[1] + 1 && Number.isInteger(round(v[3], 6)));
        return number(`A boat goes ${boat} km/h in still water. The river flows at ${river} km/h. A trip to a village up the river and back takes ${round(time)} hours.\n\nHow far away is the village?`, way, 'km',
            `Up it goes ${boat - river} km/h, back ${boat + river}. x/${boat - river} + x/${boat + river} = ${round(time)} gives x = ${way}.`, () => range(1, 200).find(x => isClose(x / (boat - river) + x / (boat + river), time)));
    }),
    q('Steps of an Escalator', 'hard', SPEED, r => {
        const [own, belt, t1] = [r.int(1, 3), r.int(1, 3), r.int(10, 30)], [fast, t2] = r.until(() => { const f = r.int(own + 1, 6); return [f, t1 * (own + belt) / (f + belt)]; }, v => Number.isInteger(v[1]) || v[0] === 6);
        const t = Number.isInteger(t2) ? [t1, t2] : [t1 * (fast + belt), t1 * (own + belt)], steps = (own + belt) * t[0];
        return number(`Somebody walks up an escalator that moves up. At ${own} ${own === 1 ? 'step' : 'steps'} per second it takes ${t[0]} seconds, at ${fast} steps per second ${t[1]} seconds.\n\nHow many steps would there be if it stood still?`, steps, 'steps',
            `The person walks ${own * t[0]} steps the first time and ${fast * t[1]} the second. The escalator does the rest, with the same speed v: ${own * t[0]} + ${t[0]}v = ${fast * t[1]} + ${t[1]}v, so v = ${belt}, and there are ${own * t[0]} + ${t[0] * belt} = ${steps} steps.`,
            () => { const v = (fast * t[1] - own * t[0]) / (t[0] - t[1]); return fast * t[1] + v * t[1]; });
    }),
    q('Runners on a Track', 'medium', SPEED, r => {
        const [a, b, c] = r.until(() => [r.int(4, 20) * 10, r.int(4, 20) * 10, r.int(4, 20) * 10], v => new Set(v).size === 3 && v.reduce(lcm) <= 3600 && v.reduce(lcm) > Math.max(...v));
        return number(`Three runners start together on a round track. They need ${a}, ${b} and ${c} seconds for a round.\n\nAfter how many seconds are all three at the start together again?`, lcm(lcm(a, b), c), 'seconds',
            `Each is at the start after every multiple of their time. The smallest number that all three divide is ${lcm(lcm(a, b), c)}.`, () => range(1, 3600).find(t => t % a === 0 && t % b === 0 && t % c === 0));
    }),
    q('Won by Some Meters', 'medium', SPEED, r => {
        const [way, x, y] = r.until(() => { const w = r.pick([100, 200, 400, 500, 1000]); return [w, r.int(1, 8) * w / 40, r.int(1, 8) * w / 40]; }, ([w, x, y]) => Number.isInteger((w - x) * (w - y) / w) && x !== y);
        const [a, b, c] = r.sample(NAMES, 3), lead = way - (way - x) * (way - y) / way;
        return number(`In a race over ${way} m, ${a} beats ${b} by ${x} m. In another one over ${way} m, ${b} beats ${c} by ${y} m.\n\nBy how many meters would ${a} beat ${c} over ${way} m, if all run as fast as before?`, lead, 'm',
            `When ${a} is done, ${b} has run ${way - x} m. ${c} runs ${way - y} m for each ${way} m of ${b}, so ${(way - x)} · ${way - y}/${way} = ${way - lead} m. That is ${lead} m less than ${way}.`,
            () => { const va = 8, vb = va * (way - x) / way, vc = vb * (way - y) / way; return way - way / va * vc; });
    }),

    q('The Angle of the Hands', 'medium', CLOCKS, r => {
        const h = r.int(1, 12), m = r.int(0, 11) * 5 + r.pick([0, 0, 2, 4]), diff = Math.abs(30 * (h % 12) - 5.5 * m), angle = Math.min(diff, 360 - diff);
        return number(`It is ${h}:${two(m)}.\n\nWhat is the smaller angle between the two hands of a clock?`, angle, 'degrees',
            `The hour hand is at 30 · ${h % 12} + ${m}/2 = ${30 * (h % 12) + m / 2} degrees, the minute hand at 6 · ${m} = ${6 * m}. The difference is ${diff}${diff > 180 ? `, and the smaller angle 360 − ${diff} = ${angle}` : ''}.`,
            () => { const [a, b] = [((h % 12) * 60 + m) / 720 * 2 * Math.PI, m / 60 * 2 * Math.PI]; return Math.acos(Math.cos(a - b)) * 180 / Math.PI; });
    }),
    q('When the Hands Meet', 'hard', CLOCKS, r => {
        const h = r.int(1, 10);
        return number(`How many minutes after ${h} o'clock are both hands of a clock at the same place?`, 60 * h / 11, 'minutes',
            `At ${h} o'clock, the minute hand is ${30 * h} degrees behind. It gains 6 − 0.5 = 5.5 degrees a minute: ${30 * h} / 5.5 = ${round(60 * h / 11)}.`, () => { let [low, high] = [0, 60]; while(high - low > 1e-10) { const t = (low + high) / 2; if(6 * t < 30 * h + t / 2) low = t; else high = t; } return low; });
    }),
    q('A Clock That Is Too Fast', 'medium', CLOCKS, r => {
        const gain = r.int(2, 12), hours = r.pick([6, 8, 9, 12, 24, 36]), start = r.int(6, 11), shown = (start * 60 + hours * (60 + gain)) % 1440, real = (start + hours) % 24;
        const text = minutes => `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
        return options(`A digital clock gains ${gain} minutes every hour. It is set right at ${two(start)}:00.\n\nWhat does it show when ${hours} hours have really passed?`, text(shown), [text((real * 60 - hours * gain + 1440) % 1440), text((real * 60 + gain) % 1440), text((shown + gain) % 1440), text((shown + 60) % 1440), text(real * 60)],
            `The real time is ${two(real)}:00. The clock has gained ${hours} · ${gain} = ${hours * gain} minutes, so it shows ${text(shown)}.`, () => { let t = start * 60; for(let i = 0; i < hours; i++) t += 60 + gain; return text(t % 1440) === text(shown); });
    }),
    q('Which Day Will It Be', 'easy', 'Calendars', r => {
        const today = r.int(0, 6), days = r.int(50, 1000), right = DAYS[(today + days) % 7];
        return sorted(`Today is ${DAYS[today]}.\n\nWhich day will it be in ${days} days?`, DAYS, right, `Every 7 days it is the same day again. ${days} = 7 · ${Math.floor(days / 7)} + ${days % 7}, so it is ${days % 7} days after ${DAYS[today]}: ${right}.`,
            () => { let d = today; for(let i = 0; i < days; i++) d = (d + 1) % 7; return DAYS[d] === right; });
    }),
    q('The Day of a Date', 'medium', 'Calendars', r => {
        const year = r.int(2001, 2060), month = r.int(1, 11), day = r.int(1, 28), first = new Date(Date.UTC(year, 0, 1)), date = new Date(Date.UTC(year, month, day));
        const name = d => DAYS[(d.getUTCDay() + 6) % 7], passed = Math.round((date - first) / 86400000), isLeap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
        return sorted(`January 1, ${year} is a ${name(first)}.\n\nWhich day is ${MONTHS[month]} ${day}, ${year}?`, DAYS, name(date),
            `${year} is ${isLeap ? 'a' : 'no'} leap year, so February has ${isLeap ? 29 : 28} days. From January 1 it is ${passed} days, and ${passed} = 7 · ${Math.floor(passed / 7)} + ${passed % 7}. That is ${passed % 7} days after ${name(first)}: ${name(date)}.`,
            () => { // Zeller's formula, without the first of January
                const [m, y] = month + 1 < 3 ? [month + 13, year - 1] : [month + 1, year], k = y % 100, j = Math.floor(y / 100);
                return DAYS[((day + Math.floor(13 * (m + 1) / 5) + k + Math.floor(k / 4) + Math.floor(j / 4) + 5 * j) % 7 + 5) % 7] === name(date);
            });
    }),
    q('Fuel for the Trip', 'easy', SPEED, r => {
        const [per100, km] = r.until(() => [r.int(4, 12), r.int(3, 20) * 50], ([l, k]) => gcd(l * k, 100) === 100), price = r.int(90, 110);
        return number(`A car needs ${per100} liters of petrol for 100 km. A liter costs ${price} rupees.\n\nHow much is the petrol for ${km} km?`, per100 * km / 100 * price, 'rupees',
            `${km} km need ${per100} · ${km / 100} = ${per100 * km / 100} liters, which cost ${per100 * km / 100 * price} rupees.`, () => km * (per100 * price / 100));
    })
];
