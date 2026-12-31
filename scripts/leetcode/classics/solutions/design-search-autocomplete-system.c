typedef struct {
    char** texts;
    int* counts;
    int size;
    char typed[256];
    int length;
} AutocompleteSystem;

AutocompleteSystem* autocompleteSystemCreate(char** sentences, int sentencesSize, int* times, int timesSize) {
    AutocompleteSystem* obj = calloc(1, sizeof(AutocompleteSystem));
    // Each new sentence needs at least two of the 5000 calls
    obj->texts = malloc((sentencesSize + 5001) * sizeof(char*));
    obj->counts = malloc((sentencesSize + 5001) * sizeof(int));
    for (int i = 0; i < sentencesSize; i++) {
        obj->texts[i] = strdup(sentences[i]);
        obj->counts[i] = times[i];
    }
    obj->size = sentencesSize;
    return obj;
}

char** autocompleteSystemInput(AutocompleteSystem* obj, char c, int* returnSize) {
    *returnSize = 0;
    if (c == '#') {
        int i = 0;
        while (i < obj->size && strcmp(obj->texts[i], obj->typed) != 0) i++;
        if (i == obj->size) {
            obj->texts[i] = strdup(obj->typed);
            obj->counts[i] = 0;
            obj->size++;
        }
        obj->counts[i]++;
        obj->length = 0;
        obj->typed[0] = 0;
        return NULL;
    }
    obj->typed[obj->length++] = c;
    obj->typed[obj->length] = 0;
    int best[3], count = 0;
    for (int i = 0; i < obj->size; i++) {
        if (strncmp(obj->texts[i], obj->typed, obj->length) != 0) continue;
        int place = count;
        while (place > 0 && (obj->counts[i] > obj->counts[best[place - 1]] || (obj->counts[i] == obj->counts[best[place - 1]] && strcmp(obj->texts[i], obj->texts[best[place - 1]]) < 0))) place--;
        if (place == 3) continue;
        if (count < 3) count++;
        for (int j = count - 1; j > place; j--) best[j] = best[j - 1];
        best[place] = i;
    }
    char** answer = malloc(3 * sizeof(char*));
    for (int i = 0; i < count; i++) answer[i] = obj->texts[best[i]];
    *returnSize = count;
    return answer;
}

void autocompleteSystemFree(AutocompleteSystem* obj) {
    free(obj);
}
