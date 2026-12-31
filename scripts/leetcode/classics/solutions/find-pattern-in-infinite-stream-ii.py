class Solution:
    def findPattern(self, infiniteStream, pattern):
        # The last bits as a number, compared with that of the pattern
        size = len(pattern)
        goal = int("".join(map(str, pattern)), 2)
        now, last = 0, (1 << size) - 1
        for i in itertools.count(1):
            now = (now << 1 | infiniteStream.next()) & last
            if i >= size and now == goal:
                return i - size
