class Solution {
    static string hostOf(const string& url) { return url.substr(0, url.find('/', 7)); }
public:
    vector<string> crawl(string startUrl, HtmlParser htmlParser) {
        unordered_set<string> seen{startUrl};
        vector<string> found{startUrl};
        size_t next = 0;
        int busy = 0;
        mutex lock;
        condition_variable changed;
        auto work = [&] {
            unique_lock<mutex> guard(lock);
            while (true) {
                changed.wait(guard, [&] { return next < found.size() || busy == 0; });
                if (next == found.size()) return;
                string url = found[next++];
                busy++;
                guard.unlock();
                vector<string> links = htmlParser.getUrls(url);
                guard.lock();
                for (string& link : links) if (hostOf(link) == hostOf(startUrl) && seen.insert(link).second) found.push_back(link);
                busy--;
                changed.notify_all();
            }
        };
        vector<thread> threads;
        for (int i = 0; i < 16; i++) threads.emplace_back(work);
        for (thread& one : threads) one.join();
        return found;
    }
};
