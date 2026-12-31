function moveSubTree(root, p, q) {
    const parents = new Map([[root, null]]);
    for (const [node] of parents) for (const child of node.children) parents.set(child, node);
    if (parents.get(p) === q) return root;
    let above = q;
    while (above && above !== p) above = parents.get(above);
    if (above) parents.get(q).children.splice(parents.get(q).children.indexOf(q), 1);
    const siblings = parents.get(p)?.children;
    if (siblings) siblings.splice(siblings.indexOf(p), 1, ...(above ? [q] : []));
    q.children.push(p);
    return siblings ? root : q;
}
