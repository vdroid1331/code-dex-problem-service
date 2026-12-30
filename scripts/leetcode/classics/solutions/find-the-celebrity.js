var solution = function (knows) {
    return function (n) {
        let star = 0;
        for (let i = 1; i < n; i++) if (knows(star, i)) star = i;
        for (let i = 0; i < n; i++) if (i !== star && (knows(star, i) || !knows(i, star))) return -1;
        return star;
    };
};
