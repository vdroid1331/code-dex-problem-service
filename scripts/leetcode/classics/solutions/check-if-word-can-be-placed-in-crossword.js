function placeWordInCrossword(board, word) {
    const lines = [...board, ...board[0].map((_, j) => board.map((row) => row[j]))].map((line) => line.join(""));
    const words = [word, [...word].reverse().join("")];
    return lines.some((line) =>
        line.split("#").some((part) => part.length === word.length && words.some((w) => [...part].every((c, i) => c === " " || c === w[i]))),
    );
}
