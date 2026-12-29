# LeetCode problems

Converts public LeetCode datasets to the CodeDex problem format and seeds them.
The result goes to `data/leetcode.json`, which is not committed.

LeetCode owns the statements. Use them for local development, and write your own
problems for a public site.

## Seed

    npm run seed:leetcode -- --dry-run
    npm run seed:leetcode -- --difficulty easy --limit 50

It writes to `ATLAS_DB_URL`. Problems with a title or slug that already exists are skipped. After
converting again, this gives problems that were imported before their new tests and languages:

    npm run seed:leetcode -- --update

They keep their ids, so submissions, lists and comments stay. Problems that were changed in the
admin panel are left alone.

## Images

    npm run images:leetcode

Saves the images in the statements to `data/images`, which is not committed either.
`data/images-manifest.json` has the file and problems for each address, and the addresses that failed.
Two always fail: they are broken in LeetCode's own text, next to the right image.

The problem service serves these files under `/images`, and points statements to them when they
are read. The database keeps the original addresses. Restart the service after downloading.

## Convert again

Put these in one folder:

| File | From |
|---|---|
| `train.jsonl`, `test.jsonl` | `LeetCodeDataset-train.jsonl` and `LeetCodeDataset-test.jsonl` of [newfacade/LeetCodeDataset](https://huggingface.co/datasets/newfacade/LeetCodeDataset) at `215604a`: tests and Python solutions |
| `ww-train.jsonl`, `ww-test.jsonl`, `ww-validation.jsonl` | The files without `ww-` in [whiskwhite/leetcode-complete](https://huggingface.co/datasets/whiskwhite/leetcode-complete) at `a05b1bf`: statements and stubs |
| `walkccc/` | [walkccc/LeetCode](https://github.com/walkccc/LeetCode) at `9b85aa1`: C++ and Java solutions |
| `doocs/` | The files `solution/*/*/Solution*` of [doocs/leetcode](https://github.com/doocs/leetcode) at `0514d2f`: solutions in all seven languages |

Then, with Docker running:

    node scripts/leetcode/convert.js <folder> /tmp/converted.json
    node scripts/leetcode/verify.js <folder> /tmp/converted.json data/leetcode.json

Add a number at the end to try only the first few problems.

## Which tests and languages stay

A wrong test would call right code wrong, so a test has to pass three checks:

1. **The rules.** `constraints.js` reads the constraints of a problem, such as `1 <= nums.length <= 10^5`
   or "All the values of nums are unique". The examples show whether it read them right.
2. **Promises.** `promises.js` has those of single problems, such as "exactly one solution" of Two Sum.
3. **Known solutions.** `verify.js` runs all of them. One that passes the examples and 80% of the tests
   counts as right, and each test that a right one fails is dropped. So is one that a third of
   all solutions that pass the examples fail: then many of the tests can be wrong. JavaScript has no vote, because
   its numbers aren't exact. Being too slow is no
   disagreement, but a test is also dropped if it is too slow for all C++, all Java or all Python solutions.

Up to 25 hidden tests are kept, half of them the longest. A problem needs a right solution in C++, Java and Python.
The other languages need one that passes all kept tests, or drivers that `checkDrivers` found
to be right: a method that returns its argument has to print each value from the tests, and what users
start with has to compile. That is how most problems get C, for which few solutions are public.

Left out: decimal answers, in-place methods, class design problems, and problems
with several right answers. The few of those that don't say so clearly have a checker in `checkers.js`.

## Input and output

- One argument after another, one value per line.
- A list is its size, then its items: on one line for numbers and characters, one per line for strings, lists and trees.
- A tree is a list in level order, with `null` for missing children.
- Answers are printed like `[1,2]`, `["a","b"]`, `true` or plain text.
- When any order is accepted, the driver sorts the answer.

## Add a language

The dataset also has stubs for `javascript`, `typescript`, `csharp`, `golang`, `kotlin`, `rust` and others.

1. Write its driver in `src/drivers`. The README of the evaluator has the steps for the rest of CodeDex.
2. Add it to `languages.js`, which describes the fields. Start with `required: false`, so problems without a solution in that language are kept.
3. Let `verify.js` run it: add it to `runners/runner.py` or add a runner.
4. Convert again, and seed with `--update`.
