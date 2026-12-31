=== Clean a Tweet | easy | Natural Language Processing, Regular Expression | clean_tweet(text: str) -> str
Texts from the internet are messy. Before counting words, bring them into one form, in this order:

1. Make all letters small.
2. Replace each link, which is `http://` or `https://` and everything up to the next space, by `<url>`.
3. Replace each `@` that is followed by letters, digits or `_`, together with all of these, by `<user>`.
4. Remove each `#` that is directly before a letter, a digit or `_`.
5. Shorten three or more equal letters in a row to two, so `sooooo` becomes `soo`.
6. Make one space of several, and remove those at both ends.
--- notes
Regular expressions do each step in one line: `(.)\1{2,}` finds a character that is repeated at least twice. The order matters, because a link can have an `@` or a `#`. Two letters stay, since "good" and "god" are different words. Models with subword tokens need less cleaning, but links and names are still often replaced, also for privacy.
--- numpy
def clean_tweet(text):
    text = re.sub(r"https?://\S*", "<url>", text.lower())
    text = re.sub(r"@\w+", "<user>", text)
    text = re.sub(r"#(?=\w)", "", text)
    text = re.sub(r"([a-z])\1{2,}", r"\1\1", text)
    return " ".join(text.split())
--- expect
"soo good! <user> look: <url>"
"nlp is fun, right?"
"<user> <user>: # alone, but tag_1 and c#"
"<url> <url> wow"
"hmm.... 1000000 yees"
--- tests
"Sooooo  good! @Ann look: https://a.example/x#y"
" #NLP is fun, right? "
"@bob_7 @Eve: # alone, but #Tag_1 and C#"
"http://x.example/@me HTTPS://Y.example wooooow".replace("wooooow", "wow")
"Hmmmmm.... 1000000 yeees"
=== Split a Text Into Words | easy | Natural Language Processing, Regular Expression | split_words(text: str) -> list
Splitting at spaces leaves `"end."` and `"end"` as two different words. Do it better. From left to right, always take the longest of these:

- a number: digits, which may have a single `.` or `,` between them, such as `3.14` or `1,000,000`
- a word: letters from `a` to `z`, small or capital, which may have a single `'` or `-` between them, such as `don't` or `state-of-the-art`
- any other character that is no space, alone

Return all of them in order.
--- notes
One regular expression with three parts, separated by `|`, and `findall`. The groups inside need `?:`, or `findall` returns only them. In `3.14.`, the last point isn't followed by a digit, so it stays alone. Languages without spaces, such as Chinese, need a dictionary or a model for this.
--- numpy
def split_words(text):
    return re.findall(r"\d+(?:[.,]\d+)*|[A-Za-z]+(?:['-][A-Za-z]+)*|\S", text)
--- check
def split_words(text):
    result, i = [], 0
    kinds = [(str.isdigit, ".,"), (str.isalpha, "'-")]
    while i < len(text):
        start = i
        i += 1
        for inside, joins in kinds:
            if inside(text[start]):
                while i < len(text) and (inside(text[i]) or text[i] in joins and i + 1 < len(text) and inside(text[i + 1])): i += 1
        if text[start] != " ": result.append(text[start:i])
    return result
--- tests
"Don't stop at 3.14."
"A state-of-the-art model, for $1,000!"
"'quoted' -5 -- well-known-"
"1.2.3, v2 and 10,5a"
"It's 5 o'clock (or 5:30)... isn't it?"
=== Where Does a Sentence End? | medium | Natural Language Processing, String | split_sentences(text: str, abbreviations: list) -> list
Not every point ends a sentence: "Dr. Lee paid 3.50 to J. Smith." is only one. The words of `text` are separated by single spaces. A sentence ends after a word if all of this is true:

- The word ends with `.`, `!` or `?`.
- It is the last word, or the next one begins with a capital letter.
- If it isn't the last word: it is no abbreviation, which means that its small form isn't in `abbreviations`, and it isn't a single capital letter with a point, such as `J.`

After the last word, the last sentence always ends. Return the sentences.
--- notes
These few rules find most ends in newspapers. They fail when an abbreviation ends a sentence: "He works at Acme Inc. She doesn't." Good splitters learn from texts which words are abbreviations, and which words often start a sentence.
--- numpy
def split_sentences(text, abbreviations):
    words, short = text.split(" "), set(abbreviations)
    sentences, start = [], 0
    for i, word in enumerate(words):
        last = i == len(words) - 1
        inside = word.lower() in short or re.fullmatch(r"[A-Z]\.", word)
        if last or word[-1] in ".!?" and words[i + 1][0].isupper() and not inside:
            sentences.append(" ".join(words[start:i + 1]))
            start = i + 1
    return sentences
--- check
def split_sentences(text, abbreviations):
    parts = re.split(r"(?<=[.!?]) (?=[A-Z])", text)
    result = [parts[0]]
    for part in parts[1:]:
        word = result[-1].split(" ")[-1]
        if word.lower() in abbreviations or len(word) == 2 and word[0].isupper() and word[1] == ".": result[-1] += " " + part
        else: result.append(part)
    return result
--- tests
"Dr. Lee paid 3.50 to J. Smith. Why? Nobody knows", ["dr.", "mr."]
"It works! is what they said. They were wrong.", []
"We met at 5 p.m. in Rome. Prof. A. B. Rossi came, too! Great.", ["p.m.", "prof."]
"He works at Acme Inc. She doesn't.", ["inc."]
"One. Two. Three? Four! five. Six", ["two."]
=== Cut Words Down to Their Stem | medium | Natural Language Processing, String | stem(words: list) -> list
A search for "connect" should also find "connected". A stemmer cuts off endings by simple rules. These are the first steps of Porter's, a little simplified. All words are in small letters. Vowels are `a`, `e`, `i`, `o`, `u`, and `y` if it isn't the first letter.

**First**, use only the first ending that fits: `sses` becomes `ss`, `ies` becomes `i`, `ss` stays, and `s` is removed.

**Then**, look at the result:

- If it ends with `eed`: make it `ee` if there is a vowel before the ending. Do nothing else.
- Otherwise, if it ends with `ed` or `ing`, and there is a vowel before the ending, remove the ending. If the rest then ends with `at`, `bl` or `iz`, add an `e`. If not, and it ends with two equal letters that are no vowels and not `l`, `s` or `z`, remove one of them.

Return the stems.
--- notes
A stem doesn't have to be a word: "ponies" becomes "poni". It only matters that "pony", after more steps, gets there, too. The condition with the vowel protects words such as "sing" and "red". A lemmatizer uses a dictionary instead, and knows that "better" belongs to "good", but it is slower.
--- numpy
def stem(words):
    has_vowel = lambda part: re.search(r"[aeiou]|.y", part) is not None
    def one(word):
        for ending, new in (("sses", "ss"), ("ies", "i"), ("ss", "ss"), ("s", "")):
            if word.endswith(ending):
                word = word[:-len(ending)] + new
                break
        if word.endswith("eed"): return word[:-1] if has_vowel(word[:-3]) else word
        for ending in ("ed", "ing"):
            rest = word[:-len(ending)]
            if word.endswith(ending) and has_vowel(rest):
                if rest.endswith(("at", "bl", "iz")): return rest + "e"
                return rest[:-1] if re.search(r"([^aeiouylsz])\1$", rest) else rest
        return word
    return [one(word) for word in words]
--- expect
["caress", "poni", "cat", "caress"]
["agree", "feed", "plaster", "bled", "motor", "sing"]
["conflate", "trouble", "size", "hop", "fall", "hiss", "fail"]
["fly", "red", "string", "cry", "try", "index", "agree"]
--- tests
["caresses", "ponies", "cats", "caress"]
["agreed", "feed", "plastered", "bled", "motoring", "sing"]
["conflated", "troubling", "sized", "hopping", "falling", "hissing", "failing"]
["flying", "red", "strings", "crying", "trying", "indexed", "agreeds"]
=== Word Error Rate | medium | Natural Language Processing, Speech, Dynamic Programming | word_error_rate(reference: str, heard: str) -> tuple(float, int)
How well did a machine understand what somebody said? Count the smallest number of words that have to be replaced, inserted or removed to turn `heard` into `reference`. The error rate is this number divided by the number of words in `reference`.

Upper and lower case are the same, and words are separated by single spaces. `heard` can be empty. Return the rate and the number of changes.
--- notes
It is the edit distance on words instead of letters, and one row of the table is enough. The rate can be above 1, if the machine heard more words than there were. For languages such as Japanese, the same is done with characters.
--- numpy
def word_error_rate(reference, heard):
    a, b = reference.lower().split(), heard.lower().split()
    row = list(range(len(b) + 1))
    for i, word in enumerate(a, 1):
        before, row[0] = row[0], i
        for j, other in enumerate(b, 1):
            before, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, before + (word != other))
    return row[-1] / len(a), row[-1]
--- check
def word_error_rate(reference, heard):
    a, b = reference.lower().split(), heard.lower().split()
    @functools.lru_cache(None)
    def changes(i, j):
        if i == len(a) or j == len(b): return len(a) - i + len(b) - j
        if a[i] == b[j]: return changes(i + 1, j + 1)
        return 1 + min(changes(i + 1, j), changes(i, j + 1), changes(i + 1, j + 1))
    return changes(0, 0) / len(a), changes(0, 0)
--- tests
"please call me back", "please call be back"
"recognize speech", "wreck a nice beach"
"The cat sat on the mat", ""
"I scream", "ice cream is what I scream for"
" ".join(pick(["a", "b", "c", "d"], 40)), " ".join(pick(["a", "b", "c", "d"], 35))
=== Fix a Typo | medium | Natural Language Processing, Hash Table, String | correct(word: str, counts: dict) -> str
`counts` says how often each known word occurs in a large text. Correct a word:

1. If it is known, return it.
2. Otherwise, take all known words that are **one** change away: remove a letter, swap two neighbors, replace a letter, or insert one. All letters are from `a` to `z`.
3. If there is none, take all known words that are two such changes away, one after the other.
4. If there is still none, return the word as it is.

Of several words, return the most frequent one, and of equally frequent ones the first in alphabetical order.
--- notes
Peter Norvig wrote this corrector during a flight. A word with `n` letters has about `54n` neighbors, so trying all of them is faster than comparing with every word of a dictionary. The idea behind it is Bayes' rule: how likely is the word, times how likely is this typo. Here, a smaller number of changes always wins, and then the frequency.
--- numpy
def correct(word, counts):
    def changed(word):
        splits = [(word[:i], word[i:]) for i in range(len(word) + 1)]
        letters = string.ascii_lowercase
        return {a + b[1:] for a, b in splits if b} | {a + b[1] + b[0] + b[2:] for a, b in splits if len(b) > 1} \
            | {a + c + b[1:] for a, b in splits if b for c in letters} | {a + c + b for a, b in splits for c in letters}
    if word in counts: return word
    near = changed(word)
    found = near & counts.keys() or {other for one in near for other in changed(one) if other in counts}
    return min(found, key=lambda other: (-counts[other], other), default=word)
--- check
def correct(word, counts):
    letters = [chr(97 + i) for i in range(26)]
    def around(w):
        out = set()
        for i in range(len(w) + 1):
            for c in letters: out.add(w[:i] + c + w[i:])
            if i < len(w):
                out.add(w[:i] + w[i + 1:])
                for c in letters: out.add(w[:i] + c + w[i + 1:])
            if i + 1 < len(w): out.add(w[:i] + w[i + 1] + w[i] + w[i + 2:])
        return out
    if word in counts: return word
    own = around(word)
    for test in (lambda other: other in own, lambda other: not own.isdisjoint(around(other))):
        best = [other for other in sorted(counts) if test(other)]
        if best: return max(best, key=lambda other: counts[other])
    return word
--- tests
"speling", {"spelling": 40, "spewing": 3, "sapling": 2}
"teh", {"the": 900, "ten": 80, "eh": 5}
"korrectud", {"corrected": 7, "correct": 90, "korea": 12}
"xyzzyx", {"the": 900, "maze": 4}
"cta", {"cat": 5, "at": 5, "act": 5, "eta": 5}
"form", {"form": 1, "from": 700}
"inacesible", {"inaccessible": 3, "accessible": 9, "invisible": 20}
=== Cut a Text at Its Most Likely Pieces | medium | Natural Language Processing, Generative AI, Dynamic Programming | unigram_tokenize(text: str, scores: dict) -> list
Byte pair encoding merges greedily. The tokenizer of T5 and Llama's first versions can instead look at all ways to cut a text. `scores` has the logarithm of the probability of each piece. Find the pieces that make up `text` and have the largest sum.

Every character of the text is also a piece, so there is always a way, and only one is the best.
--- paper
[Subword Regularization: Improving Neural Network Translation Models with Multiple Subword Candidates](https://arxiv.org/abs/1804.10959) (2018)
--- notes
Go through the text and keep the best score for each beginning, together with where its last piece starts. At the end, follow these from the back. The time is the length of the text times the length of the longest piece. For training, one can also draw one of the ways at random, so that the model sees the same word cut differently.
--- numpy
def unigram_tokenize(text, scores):
    longest = max(map(len, scores))
    best = [(0.0, 0)]
    for end in range(1, len(text) + 1):
        best.append(max((best[start][0] + scores[text[start:end]], start)
                        for start in range(max(0, end - longest), end) if text[start:end] in scores))
    pieces, end = [], len(text)
    while end > 0:
        start = best[end][1]
        pieces.append(text[start:end])
        end = start
    return pieces[::-1]
--- check
def unigram_tokenize(text, scores):
    @functools.lru_cache(None)
    def cut(i):
        if i == len(text): return 0.0, ()
        options = []
        for piece, score in scores.items():
            if text.startswith(piece, i):
                rest = cut(i + len(piece))
                options.append((score + rest[0], (piece,) + rest[1]))
        return max(options)
    return list(cut(0)[1])
--- tests
"hugs", {"h": -3.0, "u": -2.8, "g": -2.6, "s": -2.5, "hu": -3.1, "ug": -2.2, "hug": -4.4, "gs": -3.3}
"aaaa", {"a": -1.0, "aa": -1.5, "aaa": -2.6}
"unhappiness", {**{c: -5.0 for c in "unhapies"}, "un": -3.0, "happi": -6.0, "happy": -4.0, "ness": -3.5, "hap": -5.5, "pi": -5.2, "unh": -7.0}
"abababcab" * 4, {"a": -2.1, "b": -2.3, "c": -2.9, "ab": -2.4, "aba": -3.1, "bab": -3.3, "cab": -2.7, "abc": -3.6}
"lowerlowestnewer", {**{c: -4.0 for c in "lowerstn"}, "low": -3.1, "er": -2.2, "est": -2.7, "new": -3.3, "lower": -5.6, "we": -3.0}
=== Train a WordPiece Vocabulary | medium | Natural Language Processing, Generative AI, Hash Table | train_wordpiece(words: dict, merges: int) -> list
BERT's vocabulary is learned nearly like byte pair encoding, but with another rule for what to merge. `words` says how often each word occurs. At first, each word is split into its characters, and all but the first of a word get `##` in front: `h ##u ##g`. Then repeat `merges` times:

1. For each pair of neighboring pieces, compute the score `count(pair) / (count(first) · count(second))`, where words count as often as they occur.
2. Merge the pair with the largest score everywhere, from left to right. Of equal ones, take the first in alphabetical order, compared by the first piece, then by the second. The new piece has only the `##` of its first part: `##u` and `##g` become `##ug`.

Return the new pieces in order. Stop early if there is no pair left.
--- notes
The score is large if two pieces rarely occur without each other. So `##qu` is merged early, although `e` and `s` are neighbors more often. Byte pair encoding would take the most frequent pair. Google never published its trainer, and this rule is how others describe it.
--- numpy
def train_wordpiece(words, merges):
    pieces = {word: [word[0]] + ["##" + c for c in word[1:]] for word in words}
    result = []
    for _ in range(merges):
        single, pairs = collections.Counter(), collections.Counter()
        for word, count in words.items():
            for piece in pieces[word]: single[piece] += count
            for pair in zip(pieces[word], pieces[word][1:]): pairs[pair] += count
        if not pairs: break
        first, second = min(pairs, key=lambda pair: (-pairs[pair] / (single[pair[0]] * single[pair[1]]), pair))
        merged = first + second[2:]
        result.append(merged)
        for word, old in pieces.items():
            new = []
            for piece in old:
                # A piece that was just made can't be the first part again
                if new and new[-1] == first and piece == second: new[-1] = merged
                else: new.append(piece)
            pieces[word] = new
    return result
--- check
def train_wordpiece(words, merges):
    texts = [(" ".join([w[0]] + ["##" + c for c in w[1:]]), n) for w, n in words.items()]
    out = []
    while len(out) < merges:
        one, two = {}, {}
        for text, n in texts:
            parts = text.split(" ")
            for i, a in enumerate(parts):
                one[a] = one.get(a, 0) + n
                if i: two[parts[i - 1], a] = two.get((parts[i - 1], a), 0) + n
        best = None
        for (a, b), n in sorted(two.items()):
            if best is None or n * best[1] > best[0] * one[a] * one[b]: best = (n, one[a] * one[b], a, b)
        if best is None: break
        _, _, a, b = best
        out.append(a + b[2:])
        changed = []
        for text, n in texts:
            parts, i, new = text.split(" "), 0, []
            while i < len(parts):
                if parts[i:i + 2] == [a, b]:
                    new.append(a + b[2:])
                    i += 2
                else:
                    new.append(parts[i])
                    i += 1
            changed.append((" ".join(new), n))
        texts = changed
    return out
--- tests
{"hug": 10, "pug": 5, "pun": 12, "bun": 4, "hugs": 5}, 3
{"aaaa": 2, "ab": 1}, 5
{"low": 5, "lower": 2, "newest": 6, "widest": 3}, 8
{"queen": 4, "quick": 7, "equal": 3, "seen": 9, "tree": 11, "sees": 2}, 10
{"x": 3}, 2
=== A Text as Bytes | easy | Natural Language Processing, Bit Manipulation | utf8(text: str) -> list
Modern tokenizers don't start with letters but with bytes, so there is no unknown character. Turn a text into the numbers of its UTF-8 bytes, without `encode`. With the number `c = ord(character)`:

| `c` | Bytes |
|---|---|
| below 128 | `c` |
| below 2048 | `192 + top`, and one more |
| below 65536 | `224 + top`, and two more |
| others | `240 + top`, and three more |

Each of the further bytes is 128 plus 6 bits of `c`. The last one has the lowest 6 bits, the one before it the next 6, and so on. `top` is what is left of `c` above them.

Return a list of bytes for each character.
--- notes
`c & 63` are the lowest 6 bits, and `c >> 6` removes them. English needs one byte for each letter, Hindi and Chinese three, and an emoji four. So the same sentence can cost several times as many tokens in another language, if the tokenizer was trained on English.
--- numpy
def utf8(text):
    result = []
    for c in map(ord, text):
        more = 0 if c < 128 else 1 if c < 2048 else 2 if c < 65536 else 3
        first = (0, 192, 224, 240)[more] + (c >> 6 * more)
        result.append([first] + [128 + (c >> 6 * i & 63) for i in reversed(range(more))])
    return result
--- check
def utf8(text):
    return [list(c.encode("utf-8")) for c in text]
--- tests
"Aé"
"€🙂"
"नमस्ते, world"
"naïve 模型 \u007f\u0080\u07ff\u0800\uffff"
"x² + y² = z² 🚀"
=== Names That Sound the Same | easy | Natural Language Processing, String | soundex(names: list) -> list
Is it Smith or Smyth? Soundex gives both the same code. It is more than a hundred years old, and still built into most databases. For each name, which only has letters:

1. The letters get digits: `b f p v` is 1, `c g j k q s x z` is 2, `d t` is 3, `l` is 4, `m n` is 5, `r` is 6. The vowels `a e i o u y` and the letters `h w` have none.
2. Of neighbors with the same digit, only the first counts, also if there is an `h` or `w` between them, but not if there is a vowel. This includes the first letter of the name.
3. The code is the first letter as a capital, and the digits of the letters after it that count. Cut it to 4 characters, or fill it with zeros.
--- notes
Keep the last digit. A vowel resets it, `h` and `w` leave it alone. Soundex was made for English names and fails if the first letter differs, such as in "Kathy" and "Cathy". Metaphone and its successors know more rules, and today one can also compare vectors.
--- numpy
def soundex(names):
    digit = {c: d for d, letters in zip("123456", ("bfpv", "cgjkqsxz", "dt", "l", "mn", "r")) for c in letters}
    result = []
    for name in names:
        name = name.lower()
        code, last = name[0].upper(), digit.get(name[0])
        for c in name[1:]:
            if c in "hw": continue
            if c in digit and digit[c] != last: code += digit[c]
            last = digit.get(c)
        result.append((code + "000")[:4])
    return result
--- expect
["R163", "R163", "R150"]
["S530", "S530"]
["A261", "T522", "P236", "H555", "J250"]
["L000", "W252", "G362", "L300"]
--- tests
["Robert", "Rupert", "Rubin"]
["Smith", "Smyth"]
["Ashcraft", "Tymczak", "Pfister", "Honeyman", "Jackson"]
["Lee", "Washington", "Gutierrez", "Lloyd"]
=== Turn Texts Into Numbers | easy | Natural Language Processing, Hash Table | encode_texts(texts: list, smallest: int, length: int) -> tuple(list, ints, ints)
A network needs numbers in a rectangle. Words are separated by spaces.

1. Make the vocabulary: `<pad>` has the number 0, `<unk>` has 1. Then come all words that occur at least `smallest` times in all texts together, the most frequent first, and equally frequent ones in alphabetical order.
2. Write each text as `length` numbers. Unknown words become 1. Cut texts that are too long at the end, and fill short ones with 0.
3. Make a mask of the same size, with 1 for words and 0 for what was filled.

Return the vocabulary as a list, the numbers and the mask.
--- notes
Only texts for training may go into the vocabulary. Otherwise the test is easier than reality, which has unknown words. Every number for a rare word needs its own vector, but has few examples to learn it from, so rare words are left out.
--- numpy
def encode_texts(texts, smallest, length):
    rows = [text.split() for text in texts]
    counts = collections.Counter(word for row in rows for word in row)
    vocabulary = ["<pad>", "<unk>"] + sorted((w for w in counts if counts[w] >= smallest), key=lambda w: (-counts[w], w))
    ids = {word: i for i, word in enumerate(vocabulary)}
    numbers = np.zeros((len(rows), length), dtype=int)
    mask = np.zeros_like(numbers)
    for i, row in enumerate(rows):
        row = [ids.get(word, 1) for word in row[:length]]
        numbers[i, :len(row)], mask[i, :len(row)] = row, 1
    return vocabulary, numbers, mask
--- check
def encode_texts(texts, smallest, length):
    every = " ".join(texts).split()
    known = [w for w in sorted(set(every)) if every.count(w) >= smallest]
    known.sort(key=every.count, reverse=True)
    vocabulary = ["<pad>", "<unk>", *known]
    cells = [[(vocabulary.index(w) if w in known else 1, 1) for w in t.split()] + [(0, 0)] * length for t in texts]
    return vocabulary, [[c[0] for c in row[:length]] for row in cells], [[c[1] for c in row[:length]] for row in cells]
--- tests
["the cat sat", "the dog sat down there"], 2, 4
["a b a", "c"], 1, 3
["to be or not to be", "be quick", "", "not now or never not"], 2, 5
[" ".join(pick(["ant", "bee", "cow", "dog", "eel", "fox", "gnu"], k)) for k in (3, 9, 6, 12, 1)], 4, 8
=== Groups of Neighboring Words | easy | Natural Language Processing, Hash Table | ngrams(text: str, n: int, top: int) -> list
Single words say little about grammar, but pairs and triples do. Make the text small, split it at spaces, and add the word `<s>` at the start `n − 1` times, and `</s>` at the end once. Count each group of `n` words in a row.

Return the `top` most frequent groups as `[group, count]`, where the words of a group are joined by a space. Equally frequent ones are in alphabetical order of this text.
--- notes
`zip(words, words[1:], words[2:])` gives all triples, and `*(words[i:] for i in range(n))` works for any `n`. The marks let a model learn how sentences begin and end. The number of possible groups explodes with `n`, so most of them never occur, even in huge texts. This is why n-gram models need smoothing.
--- numpy
def ngrams(text, n, top):
    words = ["<s>"] * (n - 1) + text.lower().split() + ["</s>"]
    counts = collections.Counter(" ".join(group) for group in zip(*(words[i:] for i in range(n))))
    return [list(item) for item in sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:top]]
--- check
def ngrams(text, n, top):
    words = ("<s> " * (n - 1) + text.lower() + " </s>").split()
    groups = sorted(" ".join(words[i:i + n]) for i in range(len(words) - n + 1))
    counted = [[group, len(list(same))] for group, same in itertools.groupby(groups)]
    counted.sort(key=lambda item: item[1], reverse=True)
    return counted[:top]
--- tests
"the cat and the cat", 2, 3
"To be or not to be", 1, 10
"a a a a", 3, 4
" ".join(pick(["x", "y", "z"], 60)), 3, 6
"word", 4, 5
=== Bag of Words | easy | Natural Language Processing, Hash Table | bag_of_words(texts: list) -> tuple(list, ints)
The simplest way to turn a text into a vector: count its words, and forget their order. Make all texts small and split them at spaces. The vocabulary is every word of all texts, in alphabetical order.

Return the vocabulary, and a matrix with a row for each text and a column for each word, which says how often it occurs.
--- notes
"The dog bit the man" and "the man bit the dog" have the same row. For finding the topic of a text this is often good enough, and a linear classifier on such counts is a baseline that every larger model should beat. Real matrices are nearly all zeros, so libraries only store the others.
--- numpy
def bag_of_words(texts):
    rows = [text.lower().split() for text in texts]
    vocabulary = sorted({word for row in rows for word in row})
    column = {word: j for j, word in enumerate(vocabulary)}
    counts = np.zeros((len(texts), len(vocabulary)), dtype=int)
    for i, row in enumerate(rows):
        for word in row: counts[i, column[word]] += 1
    return vocabulary, counts
--- check
def bag_of_words(texts):
    vocabulary = sorted(set(" ".join(texts).lower().split()))
    return vocabulary, [[text.lower().split().count(word) for word in vocabulary] for text in texts]
--- tests
["The dog bit the man", "the man ran"]
["yes", "no no", "Yes NO"]
["", "one"]
[" ".join(pick(["red", "green", "blue", "gold", "gray"], k)) for k in (10, 4, 20, 7)]
=== TF-IDF From Scratch | medium | Natural Language Processing, Information Retrieval | tfidf(texts: list) -> array
"The" is in every text, so it says nothing about any of them. Weigh words by how rare they are. Make all texts small and split them at spaces. Each has at least one word. Use the columns of the vocabulary in alphabetical order, and compute, like scikit-learn:

```math
\text{value} = \text{count in the text} \cdot \left(\ln \frac{1 + N}{1 + n_w} + 1\right)
```

`N` is the number of texts, and `n_w` how many of them have the word. At the end, divide each row by its Euclidean length. Return the matrix.
--- notes
After dividing by the length, the dot product of two rows is their cosine similarity, and long texts have no advantage. The `1 +` acts as if there were one more text with every word, so nothing is divided by 0. The `+ 1` at the end keeps words that are everywhere from vanishing completely. BM25 refines the same idea.
--- numpy
def tfidf(texts):
    rows = [collections.Counter(text.lower().split()) for text in texts]
    vocabulary = sorted(set().union(*rows))
    counts = np.array([[row[word] for word in vocabulary] for row in rows], dtype=float)
    values = counts * (np.log((1 + len(texts)) / (1 + (counts > 0).sum(axis=0))) + 1)
    return values / np.linalg.norm(values, axis=1, keepdims=True)
--- torch
def tfidf(texts):
    rows = [text.lower().split() for text in texts]
    vocabulary = {word: j for j, word in enumerate(sorted(set(sum(rows, []))))}
    counts = torch.stack([torch.bincount(torch.tensor([vocabulary[w] for w in row]), minlength=len(vocabulary)) for row in rows]).double()
    rare = 1 - ((1 + counts.count_nonzero(0)) / (1 + len(rows))).log()
    return F.normalize(counts * rare, dim=1)
--- tests
["the cat sat", "the dog"]
["a", "a", "b a"]
["to be or not to be", "to do is to be", "do be do be do"]
[" ".join(pick(["sun", "sea", "sky", "sand", "salt", "ship"], k)) for k in (5, 12, 8, 3, 9)]
=== Words That Belong Together | medium | Natural Language Processing, Information Theory | ppmi(counts: array) -> array
"New" and "York" are neighbors more often than chance would have it. `counts[i][j]` says how often word `i` occurred near word `j`. No row or column is all zeros. The pointwise mutual information compares this with what two independent words would do:

```math
\text{PMI}(i, j) = \log_2 \frac{p(i, j)}{p(i) \, p(j)}
```

`p(i, j)` is the count divided by the sum of all counts, `p(i)` the sum of this over the row, and `p(j)` over the column. Return the matrix with negative values set to 0, also where the count is 0.
--- paper
[Word Association Norms, Mutual Information, and Lexicography](https://aclanthology.org/J90-1003/) (1990)
--- notes
A value of 3 means: 2³ = 8 times as often as by chance. Negative values would need huge texts to be reliable, so they are cut off. The rows are already useful word vectors, and Word2Vec turned out to factorize nearly this matrix. A weakness: two words that occur once, together, get the largest value of all.
--- numpy
def ppmi(counts):
    expected = counts.sum(axis=1, keepdims=True) * counts.sum(axis=0) / counts.sum()
    return np.log2(np.maximum(counts / expected, 1))
--- torch
def ppmi(counts):
    p = counts / counts.sum()
    pmi = (p.log() - p.sum(1, keepdim=True).log() - p.sum(0).log()) / math.log(2)
    return pmi.clamp(min=0)
--- tests
[[4, 0], [0, 4]]
[[2, 1, 1], [0, 3, 1]]
[[10, 10], [10, 10]]
[[max(0, v) for v in row] for row in i(-3, 12, 6, 7)]
[[max(0, v) + (r == c) for c, v in enumerate(row)] for r, row in enumerate(i(-20, 9, 12, 12))]
=== Mix Short and Long Memories | medium | Natural Language Processing, Probability | interpolate(text: str, test: str, weights: list) -> list
A model that looks at two words before the next one knows a lot, but has seldom seen both. Mix it with simpler ones. Count in `text`, whose words are separated by spaces, and for each word of `test` from the third one on compute

```math
p = \lambda_1 \, p(w) + \lambda_2 \, p(w \mid v) + \lambda_3 \, p(w \mid u, v)
```

`u` and `v` are the two words before `w` in `test`, and `weights` has the three λ. Here `p(w)` is the share of `w` among all words of the text. `p(w | v)` is the share of `w` among the words that follow `v` anywhere in the text, and `p(w | u, v)` among those that follow `u v`. If nothing ever follows, this part is 0.

Return the probabilities.
--- notes
The λ add up to 1. They are chosen on a part of the text that was not used for counting: on the same text, the longest memory would always look best. More refined models choose them for each history, depending on how often it was seen.
--- numpy
def interpolate(text, test, weights):
    words, test = text.split(), test.split()
    after = collections.defaultdict(collections.Counter)
    for i, word in enumerate(words):
        for n in range(min(i, 2) + 1): after[tuple(words[i - n:i])][word] += 1
    result = []
    for i in range(2, len(test)):
        p = 0
        for n, weight in enumerate(weights):
            found = after[tuple(test[i - n:i])]
            if found: p += weight * found[test[i]] / found.total()
        result.append(p)
    return result
--- check
def interpolate(text, test, weights):
    words, test = text.split(), test.split()
    def share(history, w):
        n = len(history)
        nexts = [words[j + n] for j in range(len(words) - n) if words[j:j + n] == history]
        return nexts.count(w) / len(nexts) if nexts else 0.0
    return [sum(l * share(test[i - n:i], test[i]) for n, l in enumerate(weights)) for i in range(2, len(test))]
--- tests
"the cat sat on the mat", "on the cat", [0.2, 0.3, 0.5]
"a b a b a c", "a b a c d", [0.1, 0.4, 0.5]
" ".join(pick(["i", "you", "we", "see", "like"], 50)), " ".join(pick(["i", "you", "we", "see", "like", "love"], 12)), [0.25, 0.25, 0.5]
" ".join(pick(["p", "q", "r"], 200)), " ".join(pick(["p", "q", "r"], 20)), [0.05, 0.15, 0.8]
=== Kneser-Ney Smoothing | hard | Natural Language Processing, Probability | kneser_ney(text: str, history: str, discount: float) -> list
"I can't read without my reading …" A simple model says "Kong", if the text is about Hong Kong, as it is a frequent word. But "Kong" only ever follows "Hong". Kneser and Ney ask instead: after how many **different** words was it seen? The words of `text` are separated by spaces. Look at all pairs of neighbors:

```math
p(w \mid v) = \frac{\max(c(v, w) - d, 0)}{c(v)} + \frac{d \cdot D(v)}{c(v)} \cdot \frac{N(w)}{P}
```

- `c(v, w)` is how often the pair occurs, and `c(v)` how many pairs begin with `v`.
- `D(v)` is how many different words follow `v`.
- `N(w)` is how many different words come before `w`, and `P` how many different pairs there are.
- `d` is `discount`, between 0 and 1.

Return `p(w | history)` for each word of the vocabulary, in alphabetical order. At least one pair begins with `history`.
--- paper
[An Empirical Study of Smoothing Techniques for Language Modeling](https://aclanthology.org/P96-1041/) (1996)
--- notes
Each pair that was seen gives away `d`, and what was collected goes to all words by `N(w) / P`. So the result adds up to 1. This was the best language model for about fifteen years, until neural networks came. Taking away the same number from every count fits what one finds when comparing two halves of a text.
--- numpy
def kneser_ney(text, history, discount):
    words = text.split()
    pairs = collections.Counter(zip(words, words[1:]))
    before = collections.Counter(w for _, w in pairs)
    follows = {w: count for (v, w), count in pairs.items() if v == history}
    total = sum(follows.values())
    rest = discount * len(follows) / total
    return [max(follows.get(w, 0) - discount, 0) / total + rest * before[w] / len(pairs) for w in sorted(set(words))]
--- check
def kneser_ney(text, history, discount):
    words = text.split()
    names = sorted(set(words))
    c = np.zeros((len(names), len(names)))
    np.add.at(c, ([names.index(w) for w in words[:-1]], [names.index(w) for w in words[1:]]), 1)
    seen, row = c > 0, c[names.index(history)]
    p = np.maximum(row - discount, 0) + np.minimum(row, discount).sum() * seen.sum(axis=0) / seen.sum()
    p = p / row.sum()
    assert abs(p.sum() - 1) < 1e-9
    return p.tolist()
--- tests
"a b a c a b", "a", 0.5
"hong kong is big and hong kong is old and my glasses are old", "my", 0.75
"to be or not to be that is the question to ask", "to", 0.7
" ".join(pick(["red", "blue", "pink", "gold", "gray", "teal"], 80)) + " red blue", "red", 0.75
=== Stupid Backoff | easy | Natural Language Processing, Hash Table | backoff_score(text: str, history: str, word: str, factor: float) -> float
Google counted groups of words in a trillion words of the web. For so much text, a very simple rule is good enough. To score how well `word` fits after the words of `history`:

- If the history and the word occur in the text one after the other, the score is their count, divided by the count of the history alone.
- Otherwise, leave out the first word of the history, and multiply the score of that with `factor`.
- With an empty history, it is the share of the word among all words of the text, which can be 0.

Words are separated by single spaces, and `history` can be empty. Count a history wherever it occurs, also at the end of the text.
--- paper
[Large Language Models in Machine Translation](https://aclanthology.org/D07-1090/) (2007)
--- notes
The scores are no probabilities, as they don't add up to 1, hence the name. The authors recommend 0.4 as the factor. Nothing has to be computed in advance but the counts, which can be spread over many machines.
--- numpy
def backoff_score(text, history, word, factor):
    words, history = text.split(), history.split()
    count = lambda group: sum(words[i:i + len(group)] == group for i in range(len(words) - len(group) + 1))
    penalty = 1
    while history:
        together = count(history + [word])
        if together: return penalty * together / count(history)
        history = history[1:]
        penalty *= factor
    return penalty * count([word]) / len(words)
--- check
def backoff_score(text, history, word, factor):
    text = text.split()
    def score(h):
        if not h: return text.count(word) / len(text)
        places = [i for i in range(len(text)) if tuple(text[i:i + len(h)]) == h]
        hits = sum(i + len(h) < len(text) and text[i + len(h)] == word for i in places)
        return hits / len(places) if hits else factor * score(h[1:])
    return score(tuple(history.split()))
--- tests
"the cat sat on the mat", "on the", "mat", 0.4
"the cat sat on the mat", "saw the", "cat", 0.4
"the cat sat on the mat", "on the", "sat", 0.4
"a b c a b d a b", "c a b", "c", 0.5
"a b c", "", "z", 0.4
" ".join(pick(["m", "n", "o"], 100)), "m n o", "n", 0.4
=== More Than Chance | medium | Natural Language Processing, Statistics | log_likelihood(both: array, first: array, second: array, total: float) -> array
Which pairs of words are real phrases? For rare words, the usual tests fail, because counts are far from a normal distribution. Dunning's ratio works. Of `total` pairs in a text, `first[k]` begin with one word, `second[k]` end with another, and `both[k]` do both. That makes a table of four counts `O`:

| | ends with the second | doesn't |
|---|---|---|
| **begins with the first** | both | first − both |
| **doesn't** | second − both | total − first − second + both |

With independent words, each count would be `E = (sum of its row) · (sum of its column) / total`. Return for each `k`

```math
G^2 = 2 \sum O \cdot \ln \frac{O}{E}
```

Counts of 0 add nothing, and no row or column of a table is all zeros.
--- paper
[Accurate Methods for the Statistics of Surprise and Coincidence](https://aclanthology.org/J93-1003/) (1993)
--- notes
Values above 10.83 happen by chance only once in a thousand cases. Unlike mutual information, the ratio grows with the amount of evidence, so a pair that was seen once never wins. The same formula finds words that are typical for one of two texts.
--- numpy
def log_likelihood(both, first, second, total):
    o = np.array([[both, first - both], [second - both, total - first - second + both]])
    e = o.sum(axis=1, keepdims=True) * o.sum(axis=0) / total
    return 2 * (o * np.log(np.where(o > 0, o, 1) / np.where(o > 0, e, 1))).sum(axis=(0, 1))
--- torch
def log_likelihood(both, first, second, total):
    entropy = lambda *counts: sum(torch.special.xlogy(c, c) for c in counts)
    cells = entropy(both, first - both, second - both, total - first - second + both)
    sums = entropy(first, total - first, second, total - second)
    return 2 * (cells - sums + total * math.log(total))
--- tests
[8], [10], [12], 1000.0
[1, 5], [1, 50], [1, 100], 1000.0
[0, 3, 7], [20, 3, 9], [30, 40, 7], 500.0
i(0, 20, 8), i(20, 60, 8), i(20, 60, 8), 5000.0
=== Keywords With TextRank | medium | Natural Language Processing, Graph | textrank(text: str, window: int, damping: float, rounds: int) -> tuple(list, list)
Which words is a text about? Let them vote for each other, as in PageRank. The words of `text` are separated by spaces. Two different words are connected if they occur somewhere with a distance of less than `window`, so with `window = 2` only direct neighbors are. How often doesn't matter.

All scores start at 1. In each of the `rounds`, compute all new scores from the old ones:

```math
S_i = (1 - d) + d \sum_{j \text{ connected to } i} \frac{S_j}{\text{number of connections of } j}
```

`d` is `damping`. Return all words in alphabetical order, and their scores.
--- paper
[TextRank: Bringing Order into Text](https://aclanthology.org/W04-3252/) (2004)
--- notes
A word is important if important words are near it. No training and no other texts are needed. In practice, only nouns and adjectives take part, and neighbors that both score high become one key phrase. With whole sentences as nodes, and their similarity as weights, the same method makes summaries.
--- numpy
def textrank(text, window, damping, rounds):
    words = text.split()
    near = {word: set() for word in sorted(words)}
    for i, word in enumerate(words):
        for other in words[i + 1:i + window]:
            if other != word:
                near[word].add(other)
                near[other].add(word)
    scores = dict.fromkeys(near, 1.0)
    for _ in range(rounds):
        scores = {w: 1 - damping + damping * sum(scores[v] / len(near[v]) for v in sorted(near[w])) for w in near}
    return list(scores), list(scores.values())
--- check
def textrank(text, window, damping, rounds):
    words = text.split()
    names, ids = np.unique(words, return_inverse=True)
    distance = abs(np.arange(len(ids))[:, None] - np.arange(len(ids)))
    links = np.zeros((len(names), len(names)))
    a, b = np.nonzero((distance < window) & (ids[:, None] != ids))
    links[ids[a], ids[b]] = 1
    s = np.ones(len(names))
    for _ in range(rounds): s = 1 - damping + damping * links @ (s / np.maximum(links.sum(axis=0), 1))
    return names.tolist(), s.tolist()
--- tests
"cats chase mice and cats sleep", 2, 0.85, 2
"one two three", 3, 0.5, 1
"deep networks learn deep features and features help networks learn", 3, 0.85, 20
" ".join(pick(["ram", "cpu", "bus", "gpu", "ssd", "fan", "led", "usb"], 40)), 4, 0.85, 30
"same same same", 2, 0.85, 3
=== Which Language Is It? | medium | Natural Language Processing, Sorting | detect_language(samples: dict, text: str, size: int) -> str
A few hundred groups of three letters are enough to tell languages apart. The profile of a text is made like this: make it small, add one space at both ends, count all groups of three characters in a row, and rank them: the most frequent gets the rank 0, the next 1, and so on. Equally frequent ones are ranked in alphabetical order. Keep only the first `size`.

Compare the profile of `text` with that of each sample in `samples`, which has a text for each language: for each group in the profile of `text`, add the difference between its two ranks, or `size` if the sample's profile doesn't have it.

Return the language with the smallest sum. If several have it, return the first in alphabetical order.
--- notes
The most frequent groups are short words and endings, such as "the" in English or "en " in German, and hardly depend on the topic. The method is from 1994, needs a few kilobytes for each language, and is right nearly always if there is a full sentence. Short texts and mixed languages are the hard part, also today.
--- numpy
def detect_language(samples, text, size):
    def profile(text):
        text = f" {text.lower()} "
        counts = collections.Counter(text[i:i + 3] for i in range(len(text) - 2))
        return {group: rank for rank, group in enumerate(sorted(counts, key=lambda g: (-counts[g], g))[:size])}
    own = profile(text)
    def distance(language):
        other = profile(samples[language])
        return sum(abs(rank - other[group]) if group in other else size for group, rank in own.items())
    return min(sorted(samples), key=distance)
--- check
def detect_language(samples, text, size):
    def ranked(t):
        t = " " + t.lower() + " "
        groups = sorted(a + b + c for a, b, c in zip(t, t[1:], t[2:]))
        unique = sorted(set(groups))
        return sorted(unique, key=groups.count, reverse=True)[:size]
    mine = ranked(text)
    totals = []
    for language, sample in samples.items():
        theirs = ranked(sample)
        totals.append((sum(abs(i - theirs.index(g)) if g in theirs else size for i, g in enumerate(mine)), language))
    return min(totals)[1]
--- tests
{"english": "the cat and the dog are in the house", "german": "der hund und die katze sind in dem haus"}, "the bird is in the tree", 20
{"english": "the cat and the dog are in the house", "german": "der hund und die katze sind in dem haus"}, "der vogel und der baum", 20
{"spanish": "el perro y el gato estan en la casa de la abuela", "italian": "il cane e il gatto sono nella casa della nonna", "french": "le chien et le chat sont dans la maison de la grand mere"}, "la maison est dans le jardin", 40
{"spanish": "el perro y el gato estan en la casa de la abuela", "italian": "il cane e il gatto sono nella casa della nonna", "french": "le chien et le chat sont dans la maison de la grand mere"}, "il libro della sorella sono due", 40
{"b": "xyz", "a": "xyz", "c": "abc"}, "qqq", 5
=== Find Texts That Mean the Same | medium | Natural Language Processing, Linear Algebra, Information Retrieval | latent_similarity(counts: array, query: array, k: int) -> array
A search for "car" misses all texts that only say "automobile". But both words occur next to "engine" and "road". Latent semantic analysis uses this. `counts` has a row for each text and a column for each word.

Take the singular value decomposition `counts = U · S · Vᵀ`, and keep the `k` columns of `V` with the largest singular values. Multiply `counts` and `query`, which is a single row, with them. Return the cosine similarity of each text with the query in this small space.

No vector there is zero, and the singular values are all different.
--- notes
The few directions that explain most of the matrix are something like topics. The sign of a singular vector is arbitrary, but it changes both sides of a dot product, so the result is always the same. This was the first method, in 1990, that found texts without a common word. Today a network computes such vectors.
--- numpy
def latent_similarity(counts, query, k):
    v = np.linalg.svd(counts, full_matrices=False)[2][:k].T
    texts, q = counts @ v, query @ v
    return texts @ q / (np.linalg.norm(texts, axis=1) * np.linalg.norm(q))
--- torch
def latent_similarity(counts, query, k):
    vectors = torch.linalg.eigh(counts.T @ counts)[1][:, -k:]
    return F.cosine_similarity(counts @ vectors, (query @ vectors)[None])
--- tests
[[1, 1, 0], [0, 1, 1], [0, 2, 0]], [1, 0, 0], 1
[[2, 0, 1, 0], [0, 1, 1, 0], [0, 0, 0, 3]], [1, 1, 0, 1], 2
[[float(v) for v in row] for row in i(0, 5, 8, 10)], [1.0, 0, 0, 2, 0, 0, 0, 1, 0, 0], 3
u(0, 2, 15, 12), u(0, 1, 12), 5
=== Topics of a Collection of Texts | hard | Natural Language Processing, Probability, Simulation | resample_topics(texts: list, topics: list, chances: list, k: int, size: int, alpha: float, beta: float) -> list
Which topics are there in thousands of texts, if nobody has labeled them? LDA gives each single word a topic, and improves these at random. `texts[d]` has the numbers of the words in text `d`, all below `size`, and `topics[d]` the current topic of each of them, below `k`.

Go through all words once, text by text and from left to right. For each word `w`, take away its topic from all counts, and compute a weight for each topic `t`:

```math
\left(n_{d,t} + \alpha\right) \cdot \frac{n_{t,w} + \beta}{n_t + size \cdot \beta}
```

`n_{d,t}` is how many words of this text have the topic `t`, `n_{t,w}` how often the word `w` has it in all texts, and `n_t` how many words have it at all. The new topic is the first one for which the sum of the weights up to and including it is larger than `chance · (sum of all weights)`. `chances[d]` has the chance for each word. Then count the word again, with its new topic.

Return the new topics in the same form as `topics`.
--- paper
[Latent Dirichlet Allocation](https://www.jmlr.org/papers/v3/blei03a.html) (2003)
--- notes
A text prefers topics it already has, and a word prefers topics where it is frequent. After some hundred rounds, words that occur together share a topic. The parameters of the model never appear, because they can be integrated away: this is collapsed Gibbs sampling. A small α means that a text has few topics.
--- numpy
def resample_topics(texts, topics, chances, k, size, alpha, beta):
    in_text, of_word, total = np.zeros((len(texts), k)), np.zeros((k, size)), np.zeros(k)
    def count(d, w, t, change):
        in_text[d, t] += change
        of_word[t, w] += change
        total[t] += change
    for d, text in enumerate(texts):
        for w, t in zip(text, topics[d]): count(d, w, t, 1)
    topics = [list(row) for row in topics]
    for d, text in enumerate(texts):
        for i, w in enumerate(text):
            count(d, w, topics[d][i], -1)
            sums = np.cumsum((in_text[d] + alpha) * (of_word[:, w] + beta) / (total + size * beta))
            topics[d][i] = int(np.argmax(sums > chances[d][i] * sums[-1]))
            count(d, w, topics[d][i], 1)
    return topics
--- check
def resample_topics(texts, topics, chances, k, size, alpha, beta):
    all_words = [[d, w, t, c] for d in range(len(texts)) for w, t, c in zip(texts[d], topics[d], chances[d])]
    for j, item in enumerate(all_words):
        others = all_words[:j] + all_words[j + 1:]
        weights = []
        for t in range(k):
            same = [o for o in others if o[2] == t]
            a, b = sum(o[0] == item[0] for o in same), sum(o[1] == item[1] for o in same)
            weights.append((a + alpha) * (b + beta) / (len(same) + size * beta))
        left = item[3] * sum(weights)
        for t, weight in enumerate(weights):
            left -= weight
            if left < 0: break
        item[2] = t
    return [[o[2] for o in all_words if o[0] == d] for d in range(len(texts))]
--- tests
[[0, 1], [1, 2]], [[0, 1], [0, 1]], [[0.3, 0.9], [0.2, 0.6]], 2, 3, 0.5, 0.1
[[0, 0, 1]], [[0, 0, 1]], [[0.95, 0.5, 0.1]], 2, 2, 0.1, 0.01
[i(0, 8, 10) for _ in range(5)], [i(0, 3, 10) for _ in range(5)], [u(0, 1, 10) for _ in range(5)], 3, 8, 0.13, 0.07
[i(0, 12, 14) for _ in range(6)], [i(0, 4, 14) for _ in range(6)], [u(0, 1, 14) for _ in range(6)], 4, 12, 0.51, 0.03
