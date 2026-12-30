function alienOrder(words) {
    const after = new Map([...words.join("")].map((letter) => [letter, new Set()]));
    for (let i = 1; i < words.length; i++) {
        const [a, b] = [words[i - 1], words[i]];
        let at = 0;
        while (at < a.length && a[at] === b[at]) at++;
        if (at === a.length) continue;
        if (at === b.length) return "";
        after.get(a[at]).add(b[at]);
    }
    let order = "";
    while (after.size > 0) {
        const next = [...after.keys()].find((letter) => ![...after.values()].some((letters) => letters.has(letter)));
        if (!next) return "";
        order += next;
        after.delete(next);
    }
    return order;
}
