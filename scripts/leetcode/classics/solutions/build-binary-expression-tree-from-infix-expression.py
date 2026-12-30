class Solution:
    def expTree(self, s: str) -> 'Node':
        rest = deque(s)
        def atom():
            c = rest.popleft()
            if c != "(":
                return Node(c)
            node = level("+-")
            rest.popleft()
            return node
        def level(signs):
            below = atom if signs == "*/" else lambda: level("*/")
            node = below()
            while rest and rest[0] in signs:
                node = Node(rest.popleft(), node, below())
            return node
        return level("+-")
