function findPattern(infiniteStream, pattern) {
    const back = [0];
    for (let i = 1, same = 0; i < pattern.length; i++) {
        while (same > 0 && pattern[i] !== pattern[same]) same = back[same - 1];
        if (pattern[i] === pattern[same]) same++;
        back.push(same);
    }
    for (let i = 0, same = 0; ; i++) {
        const bit = infiniteStream.next();
        while (same > 0 && bit !== pattern[same]) same = back[same - 1];
        if (bit === pattern[same]) same++;
        if (same === pattern.length) return i - same + 1;
    }
}
