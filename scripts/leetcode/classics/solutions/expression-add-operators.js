function addOperators(num, target) {
    const found = [];
    const extend = (position, text, total, last) => {
        if (position === num.length) {
            if (total === target) found.push(text);
            return;
        }
        for (let end = position + 1; end <= num.length; end++) {
            const part = num.slice(position, end);
            if (part.length > 1 && part[0] === "0") break;
            const value = Number(part);
            if (position === 0) {
                extend(end, part, value, value);
                continue;
            }
            extend(end, `${text}+${part}`, total + value, value);
            extend(end, `${text}-${part}`, total - value, -value);
            extend(end, `${text}*${part}`, total - last + last * value, last * value);
        }
    };
    extend(0, "", 0, 0);
    return found;
}
