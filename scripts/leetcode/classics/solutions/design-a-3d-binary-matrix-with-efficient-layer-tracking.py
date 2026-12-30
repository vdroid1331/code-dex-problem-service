class Matrix3D:
    def __init__(self, n):
        self.ones = [set() for _ in range(n)]

    def setCell(self, x, y, z):
        self.ones[x].add((y, z))

    def unsetCell(self, x, y, z):
        self.ones[x].discard((y, z))

    def largestMatrix(self):
        return max(range(len(self.ones)), key=lambda x: (len(self.ones[x]), x))
