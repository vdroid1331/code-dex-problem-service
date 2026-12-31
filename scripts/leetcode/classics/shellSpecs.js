// The four problems that want a shell script. The published solutions have to agree with ours about every test,
// and those in `wrong` have to fail.
//
// file      where the solution finds the input
// samples   [content of the file, what the statement says], and `tests` makes more contents
const lines = items => items.join('\n');
const DIGITS = '0123456789';

const phone = random => {
    const [area, middle, end] = [3, 3, 4].map(count => random.text(count, DIGITS));
    return random.chance(0.5) ? `(${area}) ${middle}-${end}` : `${area}-${middle}-${end}`;
};
/** Almost right, in one of the ways that a pattern can overlook. */
const almostPhone = random => {
    const number = phone(random);
    return random.pick([
        `${random.int(0, 9)}${number}`, `${number}${random.int(0, 9)}`, number.replace('-', ' '), number.replace(/[ -]/, ''), number.replace(/\d/, 'x'), number.replace(/\d/, ''),
        `(${random.text(3, DIGITS)})-${random.text(3, DIGITS)}-${random.text(4, DIGITS)}`, `(${random.text(3, DIGITS)}-${random.text(3, DIGITS)}-${random.text(4, DIGITS)}`,
        `${random.text(3, DIGITS)}) ${random.text(3, DIGITS)}-${random.text(4, DIGITS)}`, `+1 ${number}`, `${number}, ${phone(random)}`, number.replace(/-(?=\d{4}$)/, '.')
    ]);
};

/** Words that are there 1, 2, 3 and more times, in any order, with one or more spaces between them. */
const words = (random, count, perLine, gap = 1) => {
    const counts = random.shuffle(random.rising(count, 1, count * 2));
    const all = random.shuffle(random.distinctTexts(count, 1, 8).flatMap((word, i) => Array(counts[i]).fill(word)));
    const found = [];
    while(all.length > 0) found.push(all.splice(0, random.int(1, perLine)).reduce((line, word) => line + ' '.repeat(random.int(1, gap)) + word));
    return lines(found);
};

const table = (random, rows, columns) => lines(random.grid(rows, columns, () => random.chance(0.5) ? random.text(random.int(1, 8)) : String(random.int(-999, 99999))).map(row => row.join(' ')));

module.exports = [
    {
        slug: 'word-frequency', file: 'words.txt', task: 'print how often each word is in it',
        samples: [['the day is sunny the the\nthe sunny is is', 'the 4\nis 3\nsunny 2\nday 1']],
        tests: random => ['a', 'to be or to be or to be to', 'aa a aa  a   aa', ...[[2, 3, 1], [5, 4, 3], [8, 1, 1], [12, 10, 5], [30, 12, 1], [60, 20, 3], [120, 30, 2]].map(sizes => words(random, ...sizes))],
        solution: "awk '{ for (i = 1; i <= NF; i++) count[$i]++ } END { for (word in count) print word, count[word] }' words.txt | sort -k2,2nr",
        wrong: ['sort words.txt | uniq -c', "tr ' ' '\\n' < words.txt | sort | uniq -c | sort -nr | awk '{ print $2, $1 }'", "tr -s ' ' '\\n' < words.txt | sort | uniq -c | sort -r -k1,1 | awk '{ print $2, $1 }' | sort -k2r"]
    },
    {
        slug: 'valid-phone-numbers', file: 'file.txt', task: 'print the lines that are valid phone numbers',
        samples: [['987-123-4567\n123 456 7890\n(123) 456-7890', '987-123-4567\n(123) 456-7890']],
        tests: random => [
            '000-000-0000', '(001) 345-0000', '0(001) 345-0000\n(001) 345-00001', '123 456 7890', '123-456-7890\n123-456-78901\n1123-456-7890\n(123)456-7890\n(123) 456 7890',
            ...[5, 10, 30, 100, 1000].map(count => lines(random.many(count, () => random.chance(0.5) ? phone(random) : almostPhone(random))))
        ],
        solution: "grep -E '^(\\([0-9]{3}\\) |[0-9]{3}-)[0-9]{3}-[0-9]{4}$' file.txt",
        wrong: ['cat file.txt', "grep -E '([0-9]{3}-|\\([0-9]{3}\\) )[0-9]{3}-[0-9]{4}' file.txt", "grep -E '^\\(?[0-9]{3}\\)?[ -][0-9]{3}-[0-9]{4}$' file.txt"]
    },
    {
        slug: 'transpose-file', file: 'file.txt', task: 'print it with its rows as columns',
        samples: [['name age\nalice 21\nryan 30', 'name alice ryan\nage 21 30']],
        tests: random => ['a', 'a b c d', 'a\nb\nc\nd', '0 0\n0 0', ...[[2, 3], [5, 5], [1, 30], [30, 1], [10, 4], [40, 25], [100, 60]].map(sizes => table(random, ...sizes))],
        solution: 'columns=$(head -n 1 file.txt | wc -w)\nfor ((i = 1; i <= columns; i++)); do\n    cut -d " " -f "$i" file.txt | paste -s -d " "\ndone',
        wrong: ['cat file.txt', "tr ' ' '\\n' < file.txt"]
    },
    {
        slug: 'tenth-line', file: 'file.txt', task: 'print its tenth line, or nothing if it has fewer lines',
        samples: [[lines(Array.from({ length: 10 }, (_, i) => `Line ${i + 1}`)), 'Line 10']],
        tests: random => ['only one line', ...[9, 10, 11, 12, 25, 100, 2000].map(count => lines(random.many(count, () => random.texts(random.int(1, 6), 1, 7).join(' '))))],
        solution: "awk 'NR == 10' file.txt",
        wrong: ['tail -n 1 file.txt', 'head -n 10 file.txt | tail -n 1', 'tail -n +10 file.txt']
    }
];
