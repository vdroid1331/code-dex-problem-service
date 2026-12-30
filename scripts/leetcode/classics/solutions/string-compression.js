function compress(chars) {
    let size = 0;
    for (let i = 0; i < chars.length; ) {
        let end = i;
        while (chars[end] === chars[i]) end++;
        const letter = chars[i];
        const count = end - i;
        chars[size++] = letter;
        if (count > 1) for (const digit of String(count)) chars[size++] = digit;
        i = end;
    }
    return size;
}
