class Solution {
    private static String hostOf(String url) {
        int end = url.indexOf('/', 7);
        return end < 0 ? url : url.substring(0, end);
    }

    public List<String> crawl(String startUrl, HtmlParser htmlParser) {
        String host = hostOf(startUrl);
        Set<String> seen = new HashSet<>(List.of(startUrl));
        List<String> level = List.of(startUrl);
        while (!level.isEmpty()) {
            // All pages of a level at once
            List<List<String>> links = Collections.synchronizedList(new ArrayList<>());
            List<Thread> threads = new ArrayList<>();
            for (String url : level) {
                Thread thread = new Thread(() -> links.add(htmlParser.getUrls(url)));
                thread.start();
                threads.add(thread);
                if (threads.size() == 16) join(threads);
            }
            join(threads);
            List<String> next = new ArrayList<>();
            for (List<String> list : links) for (String link : list) if (hostOf(link).equals(host) && seen.add(link)) next.add(link);
            level = next;
        }
        return new ArrayList<>(seen);
    }

    private static void join(List<Thread> threads) {
        try {
            for (Thread thread : threads) thread.join();
        } catch (InterruptedException error) {
            throw new RuntimeException(error);
        }
        threads.clear();
    }
}
