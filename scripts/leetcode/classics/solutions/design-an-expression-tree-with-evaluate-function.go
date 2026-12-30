type Node interface {
    evaluate() int
}
type number int

func (n number) evaluate() int { return int(n) }

type sign struct {
    kind        string
    left, right Node
}

func (s sign) evaluate() int {
    a, b := s.left.evaluate(), s.right.evaluate()
    switch s.kind {
    case "+":
        return a + b
    case "-":
        return a - b
    case "*":
        return a * b
    }
    return a / b
}

func buildTree(postfix []string) Node {
    nodes := []Node{}
    for _, token := range postfix {
        if value, err := strconv.Atoi(token); err == nil {
            nodes = append(nodes, number(value))
            continue
        }
        at := len(nodes) - 2
        nodes = append(nodes[:at], sign{token, nodes[at], nodes[at+1]})
    }
    return nodes[0]
}
