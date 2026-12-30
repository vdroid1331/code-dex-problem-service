class SmallestInfiniteSet:
    def __init__(self):
        self.gone = set()

    def popSmallest(self) -> int:
        smallest = next(number for number in itertools.count(1) if number not in self.gone)
        self.gone.add(smallest)
        return smallest

    def addBack(self, num: int) -> None:
        self.gone.discard(num)
