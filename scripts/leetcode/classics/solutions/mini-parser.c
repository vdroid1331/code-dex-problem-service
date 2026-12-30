static struct NestedInteger* parse(char** text) {
    struct NestedInteger* item = NestedIntegerInit();
    if (**text != '[') {
        NestedIntegerSetInteger(item, strtol(*text, text, 10));
        return item;
    }
    for ((*text)++; **text != ']';) {
        if (**text == ',') (*text)++;
        NestedIntegerAdd(item, parse(text));
    }
    (*text)++;
    return item;
}

struct NestedInteger* deserialize(char* s) {
    return parse(&s);
}
