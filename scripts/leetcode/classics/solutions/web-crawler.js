function crawl(startUrl, htmlParser) {
    const hostOf = (url) => url.split("/")[2];
    const found = new Set([startUrl]);
    for (const url of found) {
        for (const next of htmlParser.getUrls(url)) if (hostOf(next) === hostOf(startUrl)) found.add(next);
    }
    return [...found];
}
