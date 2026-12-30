static struct Node* sum(char** s);
static struct Node* make(char val, struct Node* left, struct Node* right) {
    struct Node* node = malloc(sizeof(*node));
    *node = (struct Node){val, left, right};
    return node;
}
static struct Node* atom(char** s) {
    char c = *(*s)++;
    if (c != '(') return make(c, NULL, NULL);
    struct Node* node = sum(s);
    (*s)++;
    return node;
}
static struct Node* product(char** s) {
    struct Node* node = atom(s);
    while (**s == '*' || **s == '/') {
        char sign = *(*s)++;
        node = make(sign, node, atom(s));
    }
    return node;
}
static struct Node* sum(char** s) {
    struct Node* node = product(s);
    while (**s == '+' || **s == '-') {
        char sign = *(*s)++;
        node = make(sign, node, product(s));
    }
    return node;
}
struct Node* expTree(char* s) { return sum(&s); }
