func findSecretWord(words []string, master *Master) {
    same := func(a, b string) int {
        count := 0
        for i := range a {
            if a[i] == b[i] {
                count++
            }
        }
        return count
    }
    for len(words) > 0 {
        // The word whose worst answer leaves the fewest others
        best, least := "", len(words)+1
        for _, word := range words {
            counts := make([]int, 7)
            for _, other := range words {
                counts[same(word, other)]++
            }
            if most := slices.Max(counts[:6]); most < least {
                best, least = word, most
            }
        }
        answer := master.Guess(best)
        if answer == 6 {
            return
        }
        left := []string{}
        for _, word := range words {
            if same(word, best) == answer {
                left = append(left, word)
            }
        }
        words = left
    }
}
