function reorganizeString(s) {
    const counts = new Map();
    for (const letter of s) counts.set(letter, (counts.get(letter) ?? 0) + 1);
    const letters = [...counts].sort((a, b) => b[1] - a[1]);
    if (letters[0][1] > (s.length + 1) / 2) return "";
    const text = [];
    let at = 0;
    for (const [letter, count] of letters) {
        for (let i = 0; i < count; i++) {
            text[at] = letter;
            at += 2;
            if (at >= s.length) at = 1;
        }
    }
    return text.join("");
}
