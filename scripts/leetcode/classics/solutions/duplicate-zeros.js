function duplicateZeros(arr) {
    const { length } = arr;
    const all = arr.flatMap((item) => (item === 0 ? [0, 0] : [item]));
    for (let i = 0; i < length; i++) arr[i] = all[i];
}
