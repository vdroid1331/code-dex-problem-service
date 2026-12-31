int maxFont(char* text, int w, int h, int* fonts, int fontsSize, struct FontInfo* fontInfo) {
    int low = -1, high = fontsSize - 1;
    while (low < high) {
        int middle = (low + high + 1) / 2;
        long long width = 0;
        for (char* letter = text; *letter; letter++) width += fontInfoGetWidth(fontInfo, fonts[middle], *letter);
        if (width <= w && fontInfoGetHeight(fontInfo, fonts[middle]) <= h) low = middle;
        else high = middle - 1;
    }
    return low < 0 ? -1 : fonts[low];
}
