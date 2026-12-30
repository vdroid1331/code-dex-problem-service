from heapq import heappush, heappop


class MaxStack:
    """Both have (value, id) or ids. An id that is gone stays in the other one until it comes up there."""

    def __init__(self):
        self.stack, self.heap, self.gone = [], [], set()

    def _clean(self):
        while self.stack and self.stack[-1][1] in self.gone:
            self.stack.pop()
        while self.heap and -self.heap[0][1] in self.gone:
            heappop(self.heap)

    def push(self, x):
        count = self.count = getattr(self, "count", 0) + 1
        self.stack.append((x, count))
        heappush(self.heap, (-x, -count))

    def pop(self):
        self._clean()
        x, count = self.stack.pop()
        self.gone.add(count)
        return x

    def top(self):
        self._clean()
        return self.stack[-1][0]

    def peekMax(self):
        self._clean()
        return -self.heap[0][0]

    def popMax(self):
        self._clean()
        x, count = heappop(self.heap)
        self.gone.add(-count)
        return -x
