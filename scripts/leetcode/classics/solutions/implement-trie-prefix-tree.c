typedef struct Trie {
    struct Trie* next[26];
    bool isWord;
} Trie;

Trie* trieCreate(void) { return calloc(1, sizeof(Trie)); }

static Trie* walk(Trie* obj, char* text) {
    for (; obj && *text; text++) obj = obj->next[*text - 'a'];
    return obj;
}

void trieInsert(Trie* obj, char* word) {
    for (; *word; word++) {
        if (!obj->next[*word - 'a']) obj->next[*word - 'a'] = trieCreate();
        obj = obj->next[*word - 'a'];
    }
    obj->isWord = true;
}

bool trieSearch(Trie* obj, char* word) {
    Trie* node = walk(obj, word);
    return node && node->isWord;
}

bool trieStartsWith(Trie* obj, char* prefix) { return walk(obj, prefix) != NULL; }

void trieFree(Trie* obj) {
    for (int i = 0; i < 26; i++) if (obj->next[i]) trieFree(obj->next[i]);
    free(obj);
}
