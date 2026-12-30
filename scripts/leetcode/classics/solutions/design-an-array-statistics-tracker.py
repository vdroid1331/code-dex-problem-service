from bisect import bisect_left, insort
from collections import Counter, deque
from heapq import heappush, heappop


class StatisticsTracker:
    def __init__(self):
        self.order, self.sorted, self.total = deque(), [], 0
        self.counts, self.modes = Counter(), []

    def addNumber(self, number):
        self.order.append(number)
        insort(self.sorted, number)
        self.total += number
        self.counts[number] += 1
        heappush(self.modes, (-self.counts[number], number))

    def removeFirstAddedNumber(self):
        number = self.order.popleft()
        self.sorted.pop(bisect_left(self.sorted, number))
        self.total -= number
        self.counts[number] -= 1
        heappush(self.modes, (-self.counts[number], number))

    def getMean(self):
        return self.total // len(self.order)

    def getMedian(self):
        return self.sorted[len(self.sorted) // 2]

    def getMode(self):
        while -self.modes[0][0] != self.counts[self.modes[0][1]]:
            heappop(self.modes)
        return self.modes[0][1]
