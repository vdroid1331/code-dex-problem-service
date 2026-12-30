function areDeeplyEqual(o1: any, o2: any): boolean {
    if (o1 === o2) return true;
    if (o1 === null || o2 === null || typeof o1 !== "object" || typeof o2 !== "object") return false;
    if (Array.isArray(o1) !== Array.isArray(o2)) return false;
    const keys = Object.keys(o1);
    return keys.length === Object.keys(o2).length && keys.every((key) => Object.hasOwn(o2, key) && areDeeplyEqual(o1[key], o2[key]));
}
