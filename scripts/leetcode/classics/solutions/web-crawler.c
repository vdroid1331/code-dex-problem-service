char** crawl(char* startUrl, struct HtmlParser* htmlParser, int* returnSize) {
    char** found = malloc(1001 * sizeof(char*));
    size_t host = 7 + strcspn(startUrl + 7, "/");
    int count = 0;
    found[count++] = startUrl;
    for (int i = 0; i < count; i++) {
        int size;
        char** urls = getUrls(htmlParser, found[i], &size);
        for (int j = 0; j < size; j++) {
            if (strncmp(urls[j], startUrl, host) || (urls[j][host] && urls[j][host] != '/')) continue;
            int at = 0;
            while (at < count && strcmp(found[at], urls[j])) at++;
            if (at == count) found[count++] = urls[j];
        }
    }
    *returnSize = count;
    return found;
}
