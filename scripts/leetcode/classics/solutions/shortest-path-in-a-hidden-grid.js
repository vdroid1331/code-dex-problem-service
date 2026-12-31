function findShortestPath(master) {
    const names = "URDL";
    const steps = [-1, 0, 1, 0, -1];
    const costs = new Map([["0,0", 0]]);
    let goal = null;
    const explore = (r, c) => {
        if (master.isTarget()) goal = r + "," + c;
        for (let k = 0; k < 4; k++) {
            const next = [r + steps[k], c + steps[k + 1]];
            if (costs.has(next.join()) || !master.canMove(names[k])) continue;
            costs.set(next.join(), (master.move(names[k]), 1));
            explore(...next);
            master.move(names[(k + 2) % 4]);
        }
    };
    explore(0, 0);
    const best = new Map([["0,0", 0]]);
    const waiting = [[0, 0]];
    for (const [r, c] of waiting) for (let k = 0; k < 4; k++) {
        const next = [r + steps[k], c + steps[k + 1]];
        const cost = best.get(r + "," + c) + (costs.get(next.join()) ?? Infinity);
        if (cost < (best.get(next.join()) ?? Infinity)) {
            best.set(next.join(), cost);
            waiting.push(next);
        }
    }
    return best.get(goal) ?? -1;
}
