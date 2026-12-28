# LeetCode problems

Converts public LeetCode datasets to the CodeDex problem format and seeds them.
The result goes to `data/leetcode.json`, which is not committed.

LeetCode owns the statements. Use them for local development, and write your own
problems for a public site.

## Seed

    npm run seed:leetcode -- --dry-run
    npm run seed:leetcode -- --difficulty easy --limit 50

It writes to `ATLAS_DB_URL`. Problems with a title or slug that already exists are skipped.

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

Then, with Docker running:

    node scripts/leetcode/convert.js <folder> /tmp/converted.json
    node scripts/leetcode/verify.js <folder> /tmp/converted.json data/leetcode.json

`verify.js` runs a known solution in each language and drops the tests and problems
they don't agree on. Add a number at the end to try only the first few problems.

Left out: decimal answers, in-place methods, class design problems, and problems
with several right answers, because the checker compares text.

## Input and output

- One argument after another, one value per line.
- A list is its size, then its items: on one line for numbers and characters, one per line for strings and lists.
- A tree is a list in level order, with `null` for missing children.
- Answers are printed like `[1,2]`, `["a","b"]`, `true` or plain text.
- When any order is accepted, the driver sorts the answer.

## Add a language

The dataset also has stubs for `javascript`, `typescript`, `csharp`, `golang`, `kotlin`, `rust` and others.

1. Add `languages/<name>.js`, which writes the driver, and list it in `languages/index.js`. That file describes the fields.
   Start with `required: false`, so problems without a solution in that language are kept.
2. Let `verify.js` run it: add it to `runners/runner.py` or add a runner. If walkccc has no
   solutions for it, [doocs/leetcode](https://github.com/doocs/leetcode) covers more languages; `loadSolutions` finds the files.
3. Convert again. The seeder skips existing problems, so stubs of problems already in the database have to be updated separately.
4. In the rest of CodeDex: the `language` enum in `problem.model.js`, an executor and image in the
   evaluator (`ExecutorFactory.ts`, `constants.ts`), and `Languages.ts` in the frontend.
