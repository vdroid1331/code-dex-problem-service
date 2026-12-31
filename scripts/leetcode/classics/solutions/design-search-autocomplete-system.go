type AutocompleteSystem struct {
    counts map[string]int
    typed  string
}

func Constructor(sentences []string, times []int) AutocompleteSystem {
    counts := map[string]int{}
    for i, sentence := range sentences {
        counts[sentence] += times[i]
    }
    return AutocompleteSystem{counts, ""}
}

func (this *AutocompleteSystem) Input(c byte) []string {
    if c == '#' {
        this.counts[this.typed]++
        this.typed = ""
        return []string{}
    }
    this.typed += string(c)
    found := []string{}
    for text := range this.counts {
        if strings.HasPrefix(text, this.typed) {
            found = append(found, text)
        }
    }
    sort.Slice(found, func(i, j int) bool {
        a, b := this.counts[found[i]], this.counts[found[j]]
        return a > b || a == b && found[i] < found[j]
    })
    return found[:min(3, len(found))]
}
