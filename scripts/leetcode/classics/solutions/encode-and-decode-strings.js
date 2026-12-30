function encode(strs) {
    return strs.map((text) => `${text.length}#${text}`).join("");
}

function decode(s) {
    const strs = [];
    for (let i = 0; i < s.length; ) {
        const mark = s.indexOf("#", i);
        i = mark + 1 + Number(s.slice(i, mark));
        strs.push(s.slice(mark + 1, i));
    }
    return strs;
}
