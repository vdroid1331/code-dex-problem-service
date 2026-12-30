func addOperators(num string, target int) []string {
	found := []string{}
	var extend func(position int, text string, total, last int)
	extend = func(position int, text string, total, last int) {
		if position == len(num) {
			if total == target {
				found = append(found, text)
			}
			return
		}
		for end := position + 1; end <= len(num); end++ {
			part := num[position:end]
			if len(part) > 1 && part[0] == '0' {
				break
			}
			value, _ := strconv.Atoi(part)
			if position == 0 {
				extend(end, part, value, value)
				continue
			}
			extend(end, text+"+"+part, total+value, value)
			extend(end, text+"-"+part, total-value, -value)
			extend(end, text+"*"+part, total-last+last*value, last*value)
		}
	}
	extend(0, "", 0, 0)
	return found
}
