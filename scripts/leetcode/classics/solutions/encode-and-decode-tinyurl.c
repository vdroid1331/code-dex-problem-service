static char* urls[1000];
static int count = 0;
char* encode(char* longUrl) {
    char* text = malloc(32);
    sprintf(text, "http://tinyurl.com/%d", count);
    urls[count++] = strdup(longUrl);
    return text;
}
char* decode(char* shortUrl) { return urls[atoi(strrchr(shortUrl, '/') + 1)]; }
