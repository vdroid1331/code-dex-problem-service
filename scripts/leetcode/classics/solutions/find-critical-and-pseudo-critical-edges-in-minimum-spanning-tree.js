function findCriticalAndPseudoCriticalEdges(n, edges) {
    const order = edges.map((edge, i) => [...edge, i]).sort((a, b) => a[2] - b[2]);
    const cost = (without, first) => {
        const parent = Array.from({ length: n }, (_, i) => i);
        const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
        let total = 0;
        let parts = n;
        for (const [a, b, weight, i] of first ? [first, ...order] : order) {
            if (i === without || find(a) === find(b)) continue;
            parent[find(a)] = find(b);
            total += weight;
            parts--;
        }
        return parts === 1 ? total : Infinity;
    };
    const least = cost(-1);
    const answer = [[], []];
    for (const edge of order) {
        if (cost(edge[3]) > least) answer[0].push(edge[3]);
        else if (cost(-1, edge) === least) answer[1].push(edge[3]);
    }
    return answer;
}
