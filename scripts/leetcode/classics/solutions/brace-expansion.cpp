class Solution {
public:
    vector<string> expand(string s) {
        vector<string> words = {""};
        for (size_t i = 0; i < s.size(); i++) {
            string choices(1, s[i]);
            if (s[i] == '{') {
                choices.clear();
                for (; s[i] != '}'; i++) if (isalpha(s[i])) choices += s[i];
            }
            vector<string> longer;
            for (const string& word : words) for (char c : choices) longer.push_back(word + c);
            words = longer;
        }
        sort(words.begin(), words.end());
        return words;
    }
};
