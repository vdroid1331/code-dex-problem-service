// What single problems promise about their input in a way that constraints.js can't read. Most say
// that there is only one answer: if a test had two, a correct solution could fail it.

const countOf = items => items.reduce((counts, item) => counts.set(item, (counts.get(item) ?? 0) + 1), new Map());
const hasCounts = (items, ...wanted) => {
    const found = [...countOf(items).values()].sort((a, b) => a - b);
    return wanted.every((count, i) => found[i] === count) && found.slice(wanted.length).every(count => count === found.at(-1));
};

const hasOnePair = ({ nums, numbers = nums, target }) => {
    let pairs = 0;
    const seen = new Map();
    for(const value of numbers) {
        pairs += seen.get(target - value) ?? 0;
        seen.set(value, (seen.get(value) ?? 0) + 1);
    }
    return pairs === 1;
};

const PROMISES = {
    'two-sum': hasOnePair,
    'two-sum-ii-input-array-is-sorted': hasOnePair,
    '3sum-closest'({ nums, target }) {
        const items = nums.toSorted((a, b) => a < b ? -1 : a > b ? 1 : 0);
        const size = value => value < 0n ? -value : value;
        let best = new Set();
        let distance;
        for(let i = 0; i < items.length - 2; i++) {
            for(let left = i + 1, right = items.length - 1; left < right;) {
                const sum = items[i] + items[left] + items[right];
                const away = size(sum - target);
                if(distance === undefined || away < distance) [best, distance] = [new Set(), away];
                if(away === distance) best.add(sum);
                if(sum < target) left++;
                else right--;
            }
        }
        return best.size === 1;
    },
    'minimum-window-substring'({ s, t }) {
        const need = countOf([...t]);
        let missing = t.length;
        let shortest = Infinity;
        let found = new Set();
        for(let start = 0, end = 0; end < s.length; end++) {
            const left = need.get(s[end]) ?? 0;
            if(left > 0) missing--;
            need.set(s[end], left - 1);
            while(missing === 0) {
                const window = s.slice(start, end + 1);
                if(window.length < shortest) [shortest, found] = [window.length, new Set()];
                if(window.length === shortest) found.add(window);
                const back = need.get(s[start]) + 1;
                need.set(s[start++], back);
                if(back > 0) missing++;
            }
        }
        return found.size <= 1;
    },
    'most-frequent-number-following-key-in-an-array'({ nums, key }) {
        const counts = [...countOf(nums.filter((_, i) => i > 0 && nums[i - 1] === key)).values()].sort((a, b) => b - a);
        return counts.length > 0 && counts[0] !== counts[1];
    },
    'majority-element': ({ nums }) => Math.max(...countOf(nums).values()) > nums.length / 2,
    'element-appearing-more-than-25-in-sorted-array': ({ arr }) => [...countOf(arr).values()].filter(count => count > arr.length / 4).length === 1,
    'single-number': ({ nums }) => hasCounts(nums, 1) && nums.length % 2 === 1 && new Set(nums).size === (nums.length + 1) / 2,
    'single-number-ii': ({ nums }) => hasCounts(nums, 1) && new Set(nums).size === (nums.length + 2) / 3,
    'single-number-iii': ({ nums }) => hasCounts(nums, 1, 1) && new Set(nums).size === (nums.length + 2) / 2
};

/** args: { name: value }. True for problems that aren't listed. */
const keepsPromises = (slug, args) => PROMISES[slug]?.(args) ?? true;

module.exports = { keepsPromises };
