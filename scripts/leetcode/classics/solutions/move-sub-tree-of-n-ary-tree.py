class Solution:
    def moveSubTree(self, root: 'Node', p: 'Node', q: 'Node') -> 'Node':
        parents = {root: None}
        waiting = [root]
        for node in waiting:
            for child in node.children:
                parents[child] = node
                waiting.append(child)
        if parents[p] is q:
            return root
        above = q
        while above and above is not p:
            above = parents[above]
        if above:
            parents[q].children.remove(q)
        if parents[p]:
            siblings = parents[p].children
            at = siblings.index(p)
            siblings[at:at + 1] = [q] if above else []
        q.children.append(p)
        return root if parents[p] else q
