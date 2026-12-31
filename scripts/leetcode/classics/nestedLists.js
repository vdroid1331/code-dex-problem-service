// Like specials.js, for lists that have numbers and further lists: [[1,1],2,[1,1]]
const apiDoc = calls => Object.fromEntries(Object.entries(calls).map(([language, call]) => [language, call.split('\n').map((line, i) => `${language === 'PYTHON' ? '#' : '//'} ${i === 0 ? 'This is defined for you: ' : ''}${line}`).join('\n')]));

const START = {
    CPP: `class NestedInteger {
    bool isNumber = false;
    int value = 0;
    vector<NestedInteger> items;
public:
    NestedInteger() {}
    NestedInteger(int value) : isNumber(true), value(value) {}
    bool isInteger() const { return isNumber; }
    int getInteger() const { return value; }
    void setInteger(int number) { isNumber = true; value = number; items.clear(); }
    void add(const NestedInteger& item) { isNumber = false; items.push_back(item); }
    const vector<NestedInteger>& getList() const { return items; }
};`,
    JAVA: `class NestedInteger {
    private Integer value;
    private List<NestedInteger> items = new ArrayList<>();
    public NestedInteger() {}
    public NestedInteger(int value) { this.value = value; }
    public boolean isInteger() { return value != null; }
    public Integer getInteger() { return value; }
    public void setInteger(int value) { this.value = value; items = new ArrayList<>(); }
    public void add(NestedInteger item) { value = null; items.add(item); }
    public List<NestedInteger> getList() { return items; }
}`,
    PYTHON: `class NestedInteger:
    def __init__(self, value=None):
        self._value, self._items = value, []
    def isInteger(self) -> bool:
        return self._value is not None
    def getInteger(self) -> Optional[int]:
        return self._value
    def setInteger(self, value: int) -> None:
        self._value, self._items = value, []
    def add(self, elem: 'NestedInteger') -> None:
        self._value = None
        self._items.append(elem)
    def getList(self) -> List['NestedInteger']:
        return self._items`,
    JAVASCRIPT: `class NestedInteger {
    #value;
    #items = [];
    constructor(value = null) { this.#value = value; }
    isInteger() { return this.#value !== null; }
    getInteger() { return this.#value; }
    setInteger(value) {
        this.#value = value;
        this.#items = [];
    }
    add(elem) {
        this.#value = null;
        this.#items.push(elem);
    }
    getList() { return this.#items; }
}`,
    C: `struct NestedInteger {
    bool isNumber;
    int value;
    int size;
    struct NestedInteger** items;
};
struct NestedInteger* NestedIntegerInit() { return calloc(1, sizeof(struct NestedInteger)); }
bool NestedIntegerIsInteger(struct NestedInteger* ni) { return ni->isNumber; }
int NestedIntegerGetInteger(struct NestedInteger* ni) { return ni->value; }
void NestedIntegerSetInteger(struct NestedInteger* ni, int value) { ni->isNumber = true; ni->value = value; ni->size = 0; }
void NestedIntegerAdd(struct NestedInteger* ni, struct NestedInteger* elem) {
    ni->isNumber = false;
    if ((ni->size & (ni->size - 1)) == 0) ni->items = realloc(ni->items, (ni->size ? 2 * ni->size : 1) * sizeof(*ni->items));
    ni->items[ni->size++] = elem;
}
struct NestedInteger** NestedIntegerGetList(struct NestedInteger* ni) { return ni->items; }
int NestedIntegerGetListSize(struct NestedInteger* ni) { return ni->size; }`,
    GO: `type NestedInteger struct {
    isNumber bool
    value    int
    items    []*NestedInteger
}

func (n NestedInteger) IsInteger() bool           { return n.isNumber }
func (n NestedInteger) GetInteger() int           { return n.value }
func (n *NestedInteger) SetInteger(value int)     { n.isNumber, n.value, n.items = true, value, nil }
func (n *NestedInteger) Add(elem NestedInteger)   { n.isNumber = false; n.items = append(n.items, &elem) }
func (n NestedInteger) GetList() []*NestedInteger { return n.items }`
};

/** Reads such a list and writes one. */
const GLUE = {
    CPP: `NestedInteger judgeRead(const string& text, size_t& at) {
    if (text[at] != '[') {
        size_t length;
        int value = stoi(text.substr(at, 12), &length);
        at += length;
        return NestedInteger(value);
    }
    NestedInteger list;
    for (at++; text[at] != ']';) {
        if (text[at] == ',') at++;
        list.add(judgeRead(text, at));
    }
    at++;
    return list;
}
void judgeWrite(const NestedInteger& item, string& out) {
    if (item.isInteger()) {
        out += to_string(item.getInteger());
        return;
    }
    out += '[';
    for (size_t i = 0; i < item.getList().size(); i++) {
        if (i) out += ',';
        judgeWrite(item.getList()[i], out);
    }
    out += ']';
}`,
    JAVA: `class Judge {
    static int at = 0;
    static NestedInteger read(String text) {
        if (text.charAt(at) != '[') {
            int start = at;
            while (at < text.length() && (text.charAt(at) == '-' || Character.isDigit(text.charAt(at)))) at++;
            return new NestedInteger(Integer.parseInt(text.substring(start, at)));
        }
        NestedInteger list = new NestedInteger();
        for (at++; text.charAt(at) != ']';) {
            if (text.charAt(at) == ',') at++;
            list.add(read(text));
        }
        at++;
        return list;
    }
    static void write(NestedInteger item, StringBuilder out) {
        if (item.isInteger()) {
            out.append(item.getInteger());
            return;
        }
        out.append('[');
        for (int i = 0; i < item.getList().size(); i++) {
            if (i > 0) out.append(',');
            write(item.getList().get(i), out);
        }
        out.append(']');
    }
}`,
    PYTHON: `def _judge_read(value):
    if isinstance(value, int):
        return NestedInteger(value)
    item = NestedInteger()
    for inner in value:
        item.add(_judge_read(inner))
    return item

def _judge_write(item):
    return str(item.getInteger()) if item.isInteger() else "[" + ",".join(map(_judge_write, item.getList())) + "]"`,
    JAVASCRIPT: `const judgeRead = (value) => {
    if (!Array.isArray(value)) return new NestedInteger(value);
    const item = new NestedInteger();
    for (const inner of value) item.add(judgeRead(inner));
    return item;
};
const judgeWrite = (item) => (item.isInteger() ? String(item.getInteger()) : "[" + item.getList().map(judgeWrite).join(",") + "]");`,
    C: `static struct NestedInteger* judge_read(char** text) {
    struct NestedInteger* item = NestedIntegerInit();
    if (**text != '[') {
        NestedIntegerSetInteger(item, strtol(*text, text, 10));
        return item;
    }
    for ((*text)++; **text != ']';) {
        if (**text == ',') (*text)++;
        NestedIntegerAdd(item, judge_read(text));
    }
    (*text)++;
    return item;
}
static void judge_write(struct NestedInteger* item, FILE* out) {
    if (item->isNumber) {
        fprintf(out, "%d", item->value);
        return;
    }
    fputc('[', out);
    for (int i = 0; i < item->size; i++) {
        if (i) fputc(',', out);
        judge_write(item->items[i], out);
    }
    fputc(']', out);
}`,
    GO: `func judgeRead(text string, at *int) *NestedInteger {
    item := &NestedInteger{}
    if text[*at] != '[' {
        start := *at
        for *at < len(text) && text[*at] != ',' && text[*at] != ']' {
            *at++
        }
        value, _ := strconv.Atoi(text[start:*at])
        item.SetInteger(value)
        return item
    }
    for *at++; text[*at] != ']'; {
        if text[*at] == ',' {
            *at++
        }
        item.Add(*judgeRead(text, at))
    }
    *at++
    return item
}
func judgeWrite(item *NestedInteger) string {
    if item.IsInteger() {
        return strconv.Itoa(item.GetInteger())
    }
    items := []string{}
    for _, inner := range item.GetList() {
        items = append(items, judgeWrite(inner))
    }
    return "[" + strings.Join(items, ",") + "]"
}`
};

const withParts = bodies => Object.fromEntries(Object.entries(bodies).map(([language, body]) => [language, { start: START[language], glue: GLUE[language], body }]));
const READS = 'NestedInteger with isInteger(), getInteger() and getList()';
const WRITES = 'NestedInteger with setInteger(value) and add(item). A new one is an empty list';

const READ_DOC = apiDoc({
    CPP: READS, JAVA: READS, PYTHON: READS, JAVASCRIPT: READS, GO: 'NestedInteger with IsInteger(), GetInteger() and GetList()',
    C: 'bool NestedIntegerIsInteger(struct NestedInteger*);\nint NestedIntegerGetInteger(struct NestedInteger*);\nstruct NestedInteger** NestedIntegerGetList(struct NestedInteger*);\nint NestedIntegerGetListSize(struct NestedInteger*);'
});
const sum = name => ({
    plain: '(string nestedList) int', shown: `${name}(NestedInteger[]~ nestedList) int`,
    doc: READ_DOC,
    code: withParts({
        CPP: `size_t at = 0;\nvector<NestedInteger> items = judgeRead(nestedList, at).getList();\nreturn Solution().${name}(items);`,
        JAVA: `return new Solution().${name}(Judge.read(nestedList).getList());`,
        PYTHON: `import json\nreturn Solution().${name}(_judge_read(json.loads(nestedList)).getList())`,
        JAVASCRIPT: `return ${name}(judgeRead(JSON.parse(nestedList)).getList());`,
        C: `struct NestedInteger* list = judge_read(&nestedList);\nreturn ${name}(list->items, list->size);`,
        GO: `at := 0\nreturn ${name}(judgeRead(nestedList, &at).GetList())`
    })
});

module.exports = {
    nestedSum: sum('depthSum'),
    nestedSumInverse: sum('depthSumInverse'),

    miniParser: {
        plain: '(string s) string', shown: 'deserialize(string s) NestedInteger',
        doc: apiDoc({
            CPP: WRITES, JAVA: WRITES, PYTHON: WRITES, JAVASCRIPT: WRITES, GO: 'NestedInteger with SetInteger(value) and Add(item). A new one is an empty list',
            C: 'struct NestedInteger* NestedIntegerInit();\nvoid NestedIntegerSetInteger(struct NestedInteger*, int value);\nvoid NestedIntegerAdd(struct NestedInteger*, struct NestedInteger* item);'
        }),
        code: withParts({
            CPP: 'string out;\njudgeWrite(Solution().deserialize(s), out);\nreturn out;',
            JAVA: 'StringBuilder out = new StringBuilder();\nJudge.write(new Solution().deserialize(s), out);\nreturn out.toString();',
            PYTHON: 'return _judge_write(Solution().deserialize(s))',
            JAVASCRIPT: 'return judgeWrite(deserialize(s));',
            C: 'char* text = NULL;\nsize_t length = 0;\nFILE* out = open_memstream(&text, &length);\njudge_write(deserialize(s), out);\nfclose(out);\nreturn text;',
            GO: 'return judgeWrite(deserialize(s))'
        })
    }
};
// For moreSpecials.js. It is no problem, so it doesn't come up in a list of them
Object.defineProperty(module.exports, 'parts', { value: { START, GLUE, sumDoc: READ_DOC } });
