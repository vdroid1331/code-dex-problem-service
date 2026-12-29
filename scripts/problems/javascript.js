// What the methods of the sample problems do in JavaScript and in TypeScript. Only the line with the
// parameters differs between the two, and that is generated.
module.exports = {
    'maximum-subarray': `
let best = nums[0], current = 0;
for (const x of nums) {
    current = Math.max(current + x, x);
    best = Math.max(best, current);
}
return best;`,
    'pair-with-target-sum': `
const seen = new Map();
for (let i = 0; i < nums.length; i++) {
    const other = seen.get(target - nums[i]);
    if (other !== undefined) return [other, i];
    seen.set(nums[i], i);
}
return [];`,
    'balanced-brackets': `
const open = [];
for (const c of s) {
    if (c === "(") open.push(")");
    else if (c === "[") open.push("]");
    else if (c === "{") open.push("}");
    else if (open.pop() !== c) return false;
}
return open.length === 0;`,
    'turn-a-linked-list-around': `
let previous = null;
while (head) {
    const next = head.next;
    head.next = previous;
    previous = head;
    head = next;
}
return previous;`,
    'ways-up-the-stairs': `
let previous = 1, ways = 1;
for (let i = 2; i <= n; i++) [previous, ways] = [ways, previous + ways];
return ways;`,
    'longest-stretch-without-repeats': `
const last = new Map();
let start = 0, best = 0;
for (let i = 0; i < s.length; i++) {
    start = Math.max(start, (last.get(s[i]) ?? -1) + 1);
    last.set(s[i], i);
    best = Math.max(best, i - start + 1);
}
return best;`,
    'combine-booked-times': `
bookings.sort((a, b) => a[0] - b[0]);
const combined = [];
for (const [start, end] of bookings) {
    const last = combined.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else combined.push([start, end]);
}
return combined;`,
    'tree-floor-by-floor': `
const result = [];
let floor = root ? [root] : [];
while (floor.length > 0) {
    result.push(floor.map((node) => node.val));
    floor = floor.flatMap((node) => [node.left, node.right]).filter((node) => node !== null);
}
return result;`,
    'count-the-islands': `
let islands = 0;
for (let row = 0; row < grid.length; row++) {
    for (let column = 0; column < grid[0].length; column++) {
        if (grid[row][column] !== "1") continue;
        islands++;
        grid[row][column] = "0";
        const waiting = [[row, column]];
        for (const [r, c] of waiting) {
            for (const [nextR, nextC] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
                if (grid[nextR]?.[nextC] !== "1") continue;
                grid[nextR][nextC] = "0";
                waiting.push([nextR, nextC]);
            }
        }
    }
}
return islands;`,
    'fewest-edits-between-words': `
let row = Array.from({ length: wanted.length + 1 }, (_, j) => j);
for (let i = 1; i <= source.length; i++) {
    const next = [i];
    for (let j = 1; j <= wanted.length; j++) {
        next[j] = source[i - 1] === wanted[j - 1] ? row[j - 1] : 1 + Math.min(row[j - 1], row[j], next[j - 1]);
    }
    row = next;
}
return row[wanted.length];`,
    'average-of-every-window': `
const averages = [];
let sum = 0;
for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
    if (i >= k) sum -= nums[i - k];
    if (i >= k - 1) averages.push(sum / k);
}
return averages;`,
    'numbers-in-both-lists': `
const inFirst = new Set(first);
return [...new Set(second)].filter((x) => inFirst.has(x));`,
    'rearrange-without-twins': `
const counts = new Map();
for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1);
const letters = [...counts].sort((a, b) => b[1] - a[1]);
if (letters[0][1] > Math.ceil(s.length / 2)) return "";
// The most common letter takes the even places first, then all others follow
const result = new Array(s.length);
let place = 0;
for (const [letter, count] of letters) {
    for (let i = 0; i < count; i++) {
        result[place] = letter;
        place += 2;
        if (place >= s.length) place = 1;
    }
}
return result.join("");`
};
