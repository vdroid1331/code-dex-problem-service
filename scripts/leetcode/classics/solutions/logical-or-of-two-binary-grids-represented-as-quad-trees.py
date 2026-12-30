class Solution:
    def intersect(self, a: 'Node', b: 'Node') -> 'Node':
        if a.isLeaf:
            return a if a.val else b
        if b.isLeaf:
            return b if b.val else a
        sides = ["topLeft", "topRight", "bottomLeft", "bottomRight"]
        parts = [self.intersect(getattr(a, side), getattr(b, side)) for side in sides]
        if all(part.isLeaf and part.val == parts[0].val for part in parts):
            return parts[0]
        return Node(False, False, *parts)
