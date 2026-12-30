typedef struct Trie {
    struct Trie* next[26];
    int words, prefixes;
} Trie;

Trie* trieCreate(void) { return calloc(1, sizeof(Trie)); }

static Trie* walk(Trie* obj, char* text) {
    for (; obj && *text; text++) obj = obj->next[*text - 'a'];
    return obj;
}

static void change(Trie* obj, char* word, int by) {
    for (; *word; word++) {
        if (!obj->next[*word - 'a']) obj->next[*word - 'a'] = trieCreate();
        obj = obj->next[*word - 'a'];
        obj->prefixes += by;
    }
    obj->words += by;
}

void trieInsert(Trie* obj, char* word) { change(obj, word, 1); }
void trieErase(Trie* obj, char* word) { change(obj, word, -1); }

int trieCountWordsEqualTo(Trie* obj, char* word) {
    Trie* node = walk(obj, word);
    return node ? node->words : 0;
}

int trieCountWordsStartingWith(Trie* obj, char* prefix) {
    Trie* node = walk(obj, prefix);
    return node ? node->prefixes : 0;
}

void trieFree(Trie* obj) {
    for (int i = 0; i < 26; i++) if (obj->next[i]) trieFree(obj->next[i]);
    free(obj);
}
