const { lines, PLACEHOLDER, uses } = require('./common');

const TYPES = { long: 'int64', double: 'float64', char: 'byte', ListNode: '*ListNode', TreeNode: '*TreeNode' };
const typeOf = type => Array.isArray(type) ? `[]${typeOf(type[0])}` : TYPES[type] ?? type;

/** Of these, all items of a list are on one line. */
const ON_ONE_LINE = ['int', 'long', 'double', 'bool', 'char'];
const nameOf = type => type[0].toUpperCase() + type.slice(1);

/** Functions that read and write a type, as Go expressions. Those for lists are made from those for their items. */
const readerOf = type => !Array.isArray(type) ? `driverRead${nameOf(type)}`
    : ON_ONE_LINE.includes(type[0]) ? `driverReadItems(driverParse${nameOf(type[0])})` : `driverReadList(${readerOf(type[0])})`;
const writerOf = type => Array.isArray(type) ? `driverWriteList(${writerOf(type[0])})` : `driverWrite${nameOf(type)}`;

// Go refuses imports that aren't used, and an import can't come after the solution has started. So
// all that a solution may need are here, and each is used once.
const START = `package main

import (
    "bufio"
    "bytes"
    "cmp"
    "container/heap"
    "container/list"
    "errors"
    "fmt"
    "maps"
    "math"
    "math/bits"
    "math/rand"
    "os"
    driverDebug "runtime/debug"
    "slices"
    "sort"
    "strconv"
    "strings"
    "unicode"
)

var _, _, _, _, _, _ = bytes.Equal, cmp.Compare[int], heap.Init, list.New, errors.New, fmt.Sprint
var _, _, _, _, _ = maps.Clone[map[int]int], math.Sqrt, bits.Len, rand.Intn, slices.Sort[[]int]
var _, _ = sort.Ints, unicode.IsLetter`;

const HELPERS = `var driverIn = bufio.NewReaderSize(os.Stdin, 1<<16)
var driverOut = bufio.NewWriterSize(os.Stdout, 1<<16)

func driverLine() string {
    text, _ := driverIn.ReadString('\\n')
    return strings.TrimRight(text, "\\r\\n")
}

func driverParseInt(text string) int {
    value, _ := strconv.Atoi(text)
    return value
}

func driverParseLong(text string) int64 {
    value, _ := strconv.ParseInt(text, 10, 64)
    return value
}

func driverParseDouble(text string) float64 {
    value, _ := strconv.ParseFloat(text, 64)
    return value
}

func driverParseBool(text string) bool { return text == "true" }

func driverParseChar(text string) byte {
    if text == "" {
        return 0
    }
    return text[0]
}

func driverReadInt() int        { return driverParseInt(strings.TrimSpace(driverLine())) }
func driverReadLong() int64     { return driverParseLong(strings.TrimSpace(driverLine())) }
func driverReadDouble() float64 { return driverParseDouble(strings.TrimSpace(driverLine())) }
func driverReadBool() bool      { return driverParseBool(strings.TrimSpace(driverLine())) }
func driverReadChar() byte      { return driverParseChar(driverLine()) }
func driverReadString() string  { return driverLine() }

func driverReadItems[T any](parse func(string) T) func() []T {
    return func() []T {
        items := make([]T, driverReadInt())
        for i, text := range strings.Fields(driverLine()) {
            items[i] = parse(text)
        }
        return items
    }
}

func driverReadList[T any](read func() T) func() []T {
    return func() []T {
        items := make([]T, driverReadInt())
        for i := range items {
            items[i] = read()
        }
        return items
    }
}

func driverWriteInt(value int)        { driverOut.WriteString(strconv.Itoa(value)) }
func driverWriteLong(value int64)     { driverOut.WriteString(strconv.FormatInt(value, 10)) }
func driverWriteDouble(value float64) { driverOut.WriteString(strconv.FormatFloat(value, 'g', 15, 64)) }
func driverWriteBool(value bool)      { driverOut.WriteString(strconv.FormatBool(value)) }
func driverWriteChar(value byte)      { driverWriteString(string([]byte{value})) }

func driverWriteString(value string) {
    driverOut.WriteByte('"')
    for i := 0; i < len(value); i++ {
        if value[i] == '"' || value[i] == '\\\\' {
            driverOut.WriteByte('\\\\')
        }
        driverOut.WriteByte(value[i])
    }
    driverOut.WriteByte('"')
}

func driverWriteList[T any](write func(T)) func([]T) {
    return func(items []T) {
        driverOut.WriteByte('[')
        for i, item := range items {
            if i > 0 {
                driverOut.WriteByte(',')
            }
            write(item)
        }
        driverOut.WriteByte(']')
    }
}`;

const LIST_NODE = `
func driverReadListNode() *ListNode {
    start := &ListNode{}
    last := start
    for _, value := range driverReadItems(driverParseInt)() {
        last.Next = &ListNode{Val: value}
        last = last.Next
    }
    return start.Next
}

func driverWriteListNode(node *ListNode) {
    driverOut.WriteByte('[')
    for ; node != nil; node = node.Next {
        driverWriteInt(node.Val)
        if node.Next != nil {
            driverOut.WriteByte(',')
        }
    }
    driverOut.WriteByte(']')
}`;

const TREE_NODE = `
func driverReadTreeNode() *TreeNode {
    driverLine()
    values := strings.Fields(driverLine())
    next := func() *TreeNode {
        if len(values) == 0 {
            return nil
        }
        text := values[0]
        values = values[1:]
        if text == "null" {
            return nil
        }
        return &TreeNode{Val: driverParseInt(text)}
    }
    root := next()
    parents := []*TreeNode{root}
    for i := 0; i < len(parents); i++ {
        if parents[i] == nil {
            continue
        }
        parents[i].Left = next()
        parents[i].Right = next()
        parents = append(parents, parents[i].Left, parents[i].Right)
    }
    return root
}

func driverWriteTreeNode(root *TreeNode) {
    nodes := []*TreeNode{root}
    count := 0
    for i := 0; i < len(nodes); i++ {
        if nodes[i] != nil {
            count = i + 1
            nodes = append(nodes, nodes[i].Left, nodes[i].Right)
        }
    }
    driverOut.WriteByte('[')
    for i, node := range nodes[:count] {
        if i > 0 {
            driverOut.WriteByte(',')
        }
        if node == nil {
            driverOut.WriteString("null")
        } else {
            driverWriteInt(node.Val)
        }
    }
    driverOut.WriteByte(']')
}`;

function driver(signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params, returns } = signature;
    return {
        startSnippet: lines(
            START,
            list && `
type ListNode struct {
    Val  int
    Next *ListNode
}`,
            tree && `
type TreeNode struct {
    Val   int
    Left  *TreeNode
    Right *TreeNode
}`
        ),
        endSnippet: lines(
            HELPERS,
            list && LIST_NODE,
            tree && TREE_NODE,
            `
func main() {
    driverDebug.SetMaxStack(100 << 20) // or endless recursion would look like a lack of memory
    defer driverOut.Flush()`,
            ...params.map(({ type }, i) => `    arg${i} := ${readerOf(type)}()`),
            `    answer := ${name}(${params.map((_, i) => `arg${i}`).join(', ')})`,
            sortOutput && '    slices.Sort(answer) // any order is accepted',
            returns === 'string' ? '    driverOut.WriteString(answer)' : returns === 'char' ? '    driverOut.WriteByte(answer)' : `    ${writerOf(returns)}(answer)`,
            `    driverOut.WriteByte('\\n')
}`
        )
    };
}

function stub({ name, params, returns }) {
    const list = params.map(({ name, type }) => `${name} ${typeOf(type)}`);
    return `func ${name}(${list.join(', ')}) ${typeOf(returns)} {\n    ${PLACEHOLDER}\n}`;
}

module.exports = { driver, stub };
