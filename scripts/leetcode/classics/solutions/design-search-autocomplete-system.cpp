class AutocompleteSystem {
    map<string, int> counts;
    string typed;
public:
    AutocompleteSystem(vector<string>& sentences, vector<int>& times) {
        for (size_t i = 0; i < sentences.size(); i++) counts[sentences[i]] += times[i];
    }

    vector<string> input(char c) {
        if (c == '#') {
            counts[typed]++;
            typed.clear();
            return {};
        }
        typed += c;
        vector<pair<int, string>> found;
        for (auto it = counts.lower_bound(typed); it != counts.end() && it->first.compare(0, typed.size(), typed) == 0; ++it) found.push_back({-it->second, it->first});
        sort(found.begin(), found.end());
        vector<string> best;
        for (size_t i = 0; i < found.size() && i < 3; i++) best.push_back(found[i].second);
        return best;
    }
};
