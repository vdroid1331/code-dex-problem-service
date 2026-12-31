// Areas, volumes and right triangles
const { generator, isClose, number, range, round } = require('./write');

const q = generator('Aptitude');
const SHAPES = 'Geometry';
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];

module.exports = [
    q('A Path Around the Garden', 'easy', SHAPES, r => {
        const a = r.int(10, 40), b = r.int(8, 30), w = r.int(1, 4), area = (a + 2 * w) * (b + 2 * w) - a * b;
        return number(`A garden is ${a} m long and ${b} m wide. A path of ${w} m goes all around it, on the outside.\n\nWhat is the area of the path?`, area, 'm²',
            `With the path it is ${a + 2 * w} by ${b + 2 * w} m: ${(a + 2 * w) * (b + 2 * w)} m². Without the garden, ${a * b} m², that leaves ${area}.`, () => 2 * a * w + 2 * b * w + 4 * w * w);
    }),
    q('Turns of a Wheel', 'easy', SHAPES, r => {
        const d = r.pick([35, 42, 56, 63, 70, 84]), turns = r.int(5, 60) * 10, meters = d * 22 / 7 * turns / 100;
        return number(`A wheel has a diameter of ${d} cm.\n\nHow many times does it turn on ${round(meters)} m? Take 22/7 for π.`, turns, 'times',
            `One turn is ${d} · 22/7 = ${d * 22 / 7} cm. ${round(meters)} m are ${round(meters * 100)} cm, which is ${turns} turns.`, () => { let [way, n] = [0, 0]; while(way < meters * 100 - 1e-6) { way += d * 22 / 7; n++; } return n; });
    }),
    q('A Ladder at the Wall', 'easy', SHAPES, r => {
        const [a, b, c] = r.pick(TRIPLES), k = r.int(1, 3) / 4, [foot, high] = [a, b];
        return number(`A ladder of ${c * k} m stands against a wall. Its foot is ${foot * k} m away from the wall.\n\nHow high does it reach?`, high * k, 'm',
            `The wall, the ground and the ladder are a right triangle: ${c * k}² − ${foot * k}² = ${round((c * k) ** 2 - (foot * k) ** 2)} = ${high * k}².`, () => c * k * Math.sin(Math.acos(foot / c)));
    }),
    q('The Shadow of a Tower', 'easy', SHAPES, r => {
        const stick = r.int(2, 6) / 2, factor = r.int(2, 6) / 2, tower = r.int(10, 60);
        return number(`A stick of ${stick} m has a shadow of ${stick * factor} m. At the same time, a tower has a shadow of ${tower * factor} m.\n\nHow high is the tower?`, tower, 'm',
            `Each shadow is ${factor} times as long as what makes it: ${tower * factor} / ${factor} = ${tower}.`, () => range(1, 100).find(h => isClose(h / (tower * factor), stick / (stick * factor))));
    }),
    q('Longer and Narrower', 'medium', SHAPES, r => {
        const up = r.int(10, 60, 10), down = r.int(10, 50, 10), net = round((100 + up) * (100 - down) / 100 - 100);
        return number(`A rectangle gets ${up}% longer and ${down}% narrower.\n\nBy how many percent does its area change? Write a minus if it gets smaller.`, net, '%',
            `${1 + up / 100} · ${round(1 - down / 100)} = ${round((100 + net) / 100, 4)} of the old area, so ${net}%.`, () => { const [a, b] = [40, 30]; return ((a + a * up / 100) * (b - b * down / 100) / (a * b) - 1) * 100; });
    }),
    q('Water in a Tank', 'medium', SHAPES, r => {
        const [a, b, h] = [r.int(4, 20) * 10, r.int(3, 12) * 10, r.int(2, 9) * 10], flow = r.pick([5, 8, 10, 12]), minutes = a * b * h / 1000 / flow;
        return number(`A tank is ${a} cm long and ${b} cm wide. ${flow} liters of water flow into it each minute.\n\nAfter how many minutes is the water ${h} cm high?`, minutes, 'minutes',
            `That is ${a} · ${b} · ${h} = ${a * b * h} cm³, or ${a * b * h / 1000} liters: ${a * b * h / 1000} / ${flow} = ${round(minutes)}.`, () => h / (flow * 1000 / (a * b)));
    }),
    q('One Ball Into Many', 'medium', SHAPES, r => {
        const small = r.int(1, 4), times = r.int(2, 8);
        return number(`A metal ball with a radius of ${small * times} cm is melted, and made into balls with a radius of ${small} cm.\n\nHow many are there?`, times ** 3, 'balls',
            `The volume grows with the third power of the radius. The radius is ${times} times as long, so it makes ${times}³ = ${times ** 3}.`, () => { const volume = x => 4 / 3 * Math.PI * x ** 3; return volume(small * times) / volume(small); });
    }),
    q('A Wire in Another Shape', 'medium', SHAPES, r => {
        const side = r.int(1, 8) * 11, radius = side * 4 / (2 * 22 / 7);
        return number(`A wire is bent into a square with sides of ${side} cm. Then it is bent into a circle.\n\nWhat is the radius of the circle? Take 22/7 for π.`, radius, 'cm',
            `The wire is 4 · ${side} = ${4 * side} cm long. 2 · 22/7 · r = ${4 * side} gives r = ${radius}.`, () => range(1, 100).find(x => isClose(2 * 22 / 7 * x, 4 * side)));
    }),
    q('Across the Field', 'easy', SHAPES, r => {
        const [a, b, c] = r.pick(TRIPLES), k = r.int(2, 12) * 5;
        return number(`A field is ${a * k} m long and ${b * k} m wide.\n\nHow many meters shorter is the way straight across, from corner to corner, than along two sides?`, (a + b - c) * k, 'm',
            `Along the sides it is ${(a + b) * k} m. Across it is the root of ${a * k}² + ${b * k}², which is ${c * k} m. The difference is ${(a + b - c) * k}.`, () => (a + b) * k - Math.hypot(a * k, b * k));
    }),
    q('The Missing Side', 'medium', SHAPES, r => {
        const [a, b] = r.until(() => [r.int(5, 40), r.int(3, 30)], ([a, b]) => a > b);
        return number(`A rectangle has a perimeter of ${2 * (a + b)} m and an area of ${a * b} m².\n\nHow long is its longer side?`, a, 'm',
            `Both sides together are ${a + b}, and multiplied they are ${a * b}. That fits ${a} and ${b}.`, () => ((a + b) + Math.sqrt((a + b) ** 2 - 4 * a * b)) / 2);
    })
];
