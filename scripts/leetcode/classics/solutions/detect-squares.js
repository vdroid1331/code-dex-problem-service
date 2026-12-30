class DetectSquares {
    constructor() { this.points = new Map(); }

    add([x, y]) {
        const key = x * 2000 + y;
        this.points.set(key, (this.points.get(key) ?? 0) + 1);
    }

    count([x, y]) {
        const at = (a, b) => this.points.get(a * 2000 + b) ?? 0;
        let total = 0;
        for (const [key, times] of this.points) {
            const [a, b] = [Math.floor(key / 2000), key % 2000];
            if (a !== x && Math.abs(a - x) === Math.abs(b - y)) total += times * at(a, y) * at(x, b);
        }
        return total;
    }
}
