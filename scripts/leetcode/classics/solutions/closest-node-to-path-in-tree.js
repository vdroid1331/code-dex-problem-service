function closestNode(n, edges, query) {
    const near = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
        near[a].push(b);
        near[b].push(a);
    }
    const [parent, depth] = [Array(n).fill(-1), Array(n).fill(0)];
    const order = [0];
    for (const node of order) {
        for (const next of near[node]) {
            if (next === parent[node]) continue;
            parent[next] = node;
            depth[next] = depth[node] + 1;
            order.push(next);
        }
    }
    const meet = (a, b) => {
        while (a !== b) {
            if (depth[a] >= depth[b]) a = parent[a];
            else b = parent[b];
        }
        return a;
    };
    // The deepest place where two of the three ways to the root meet
    return query.map(([start, end, node]) => [meet(start, end), meet(start, node), meet(end, node)].reduce((a, b) => (depth[b] > depth[a] ? b : a)));
}
