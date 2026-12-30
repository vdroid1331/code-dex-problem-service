typedef struct WordDictionary {
    struct WordDictionary* next[26];
    bool isWord;
} WordDictionary;

WordDictionary* wordDictionaryCreate(void) { return calloc(1, sizeof(WordDictionary)); }

void wordDictionaryAddWord(WordDictionary* obj, char* word) {
    for (; *word; word++) {
        if (!obj->next[*word - 'a']) obj->next[*word - 'a'] = wordDictionaryCreate();
        obj = obj->next[*word - 'a'];
    }
    obj->isWord = true;
}

bool wordDictionarySearch(WordDictionary* obj, char* word) {
    if (!obj) return false;
    if (!*word) return obj->isWord;
    if (*word != '.') return wordDictionarySearch(obj->next[*word - 'a'], word + 1);
    for (int i = 0; i < 26; i++) if (wordDictionarySearch(obj->next[i], word + 1)) return true;
    return false;
}

void wordDictionaryFree(WordDictionary* obj) {
    for (int i = 0; i < 26; i++) if (obj->next[i]) wordDictionaryFree(obj->next[i]);
    free(obj);
}
