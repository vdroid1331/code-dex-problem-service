class Solution:
    def findNumber(self) -> int:
        n, before = 0, commonBits(0)
        for bit in range(30):
            commonBits(1 << bit)
            # It had this bit if there is one more zero now
            now = commonBits(0)
            if now > before:
                n |= 1 << bit
            before = now
        return n
