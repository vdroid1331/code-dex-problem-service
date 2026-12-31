from concurrent.futures import ThreadPoolExecutor

class Solution:
    def crawl(self, startUrl: str, htmlParser: 'HtmlParser') -> List[str]:
        host = startUrl.split("/")[2]
        seen, level = {startUrl}, [startUrl]
        with ThreadPoolExecutor(16) as pool:
            while level:
                links = {link for found in pool.map(htmlParser.getUrls, level) for link in found}
                level = [link for link in links if link not in seen and link.split("/")[2] == host]
                seen.update(level)
        return list(seen)
