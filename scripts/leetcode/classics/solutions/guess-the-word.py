class Solution:
    def findSecretWord(self, words, master):
        same = lambda a, b: sum(x == y for x, y in zip(a, b))
        while words:
            # The word whose worst answer leaves the fewest others
            def worst(word):
                counts = [0] * 7
                for other in words:
                    counts[same(word, other)] += 1
                return max(counts[:6])
            best = min(words, key=worst)
            answer = master.guess(best)
            if answer == 6:
                return
            words = [word for word in words if same(word, best) == answer]
