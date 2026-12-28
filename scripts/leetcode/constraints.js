// Some tests in the dataset break the problem's own rules. This checks the simple
// ones, such as "1 <= nums.length <= 10^5". Rules it can't read are ignored.

const LESS = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '==': (a, b) => a === b };

/** constraints: plain text lines. args: { name: value }. */
function meetsConstraints(constraints, args) {
    return constraints.every(line => {
        const letters = line.match(/^(\w+)(?:\[i\])? (?:consists?|contains?) (?:of )?(?:only )?lower-?case English letters\.?$/i);
        if(letters && letters[1] in args) return [args[letters[1]]].flat(9).every(text => /^[a-z]*$/.test(text));

        const parts = line.replace(/\.$/, '').split(/\s*(<=|<|==)\s*/);
        return parts.every((operator, i) => {
            if(i % 2 === 0) return true;
            const left = values(parts[i - 1], args);
            const right = values(parts[i + 1], args);
            return !left || !right || left.every(a => right.every(b => LESS[operator](a, b)));
        });
    });
}

/** The numbers a term stands for, or undefined if it isn't understood. */
function values(term, args) {
    const number = term.replace(/,/g, '').match(/^(-)?(?:(\d+) \* )?(\d+)(?:\^(\d+))?(?: - (\d+))?$/);
    if(number) {
        const [, minus, factor = 1, base, exponent = 1, less = 0] = number;
        const size = BigInt(factor) * BigInt(base) ** BigInt(exponent);
        return [(minus ? -size : size) - BigInt(less)];
    }
    const [, name, indexes, length] = term.match(/^([A-Za-z_]\w*)((?:\[\w+\])*)(\.length)?$/) ?? [];
    if(!name || !Object.hasOwn(args, name)) return undefined;
    // [0] and the like are single items, not all of them
    if(/\[\d/.test(indexes)) return undefined;
    const depth = (indexes.match(/\[/g) ?? []).length;
    let found = [args[name]];
    for(let i = 0; i < depth; i++) {
        if(!found.every(Array.isArray)) return undefined;
        found = found.flat();
    }
    if(length) return found.every(item => item?.length !== undefined) ? found.map(item => BigInt(item.length)) : undefined;
    return found.every(item => typeof item === 'bigint') ? found : undefined;
}

module.exports = { meetsConstraints };
