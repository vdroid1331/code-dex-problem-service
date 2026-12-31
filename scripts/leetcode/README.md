# LeetCode problems

Converts public LeetCode datasets to the CodeDex problem format and seeds them.
The result goes to `data/leetcode.json`, which is not committed.

LeetCode owns the statements. Use them for local development, and write your own
problems for a public site. Those of the problems that LeetCode sells are written in our own words.

## Seed

    npm run seed:leetcode -- --dry-run
    npm run seed:leetcode -- --difficulty easy --limit 50

It writes to `ATLAS_DB_URL`. Problems with a title or slug that already exists are skipped. After
converting again, this gives problems that were imported before their new tests and languages:

    npm run seed:leetcode -- --update

They keep their ids, so submissions, lists and comments stay. Problems that were changed in the
admin panel are left alone. Every problem has its number on LeetCode. Those that were imported before
numbers existed get theirs each time this runs, also without `--update`. Those from before problems had a status get one, too.

To write to MongoDB Atlas, see the [README of codedex-infra](https://github.com/vdroid1331/codedex-infra#mongodb-atlas).

## Images

    npm run images:leetcode

Saves the images in the statements to `data/images`, which is not committed either.
`data/images-manifest.json` has the file and problems for each address, and the addresses that failed.
Three always fail: they are broken in LeetCode's own text, next to the right image.

The problem service serves these files under `/images`, and points statements to them when they
are read. The database keeps the original addresses. Restart the service after downloading.

## Convert again

Put these in `data/sources`, which is not committed. They take about 400 MB:

| File | From |
|---|---|
| `train.jsonl`, `test.jsonl` | `LeetCodeDataset-train.jsonl` and `LeetCodeDataset-test.jsonl` of [newfacade/LeetCodeDataset](https://huggingface.co/datasets/newfacade/LeetCodeDataset) at `215604a`: tests and Python solutions |
| `ww-train.jsonl`, `ww-test.jsonl`, `ww-validation.jsonl` | The files without `ww-` in [whiskwhite/leetcode-complete](https://huggingface.co/datasets/whiskwhite/leetcode-complete) at `a05b1bf`: statements and stubs |
| `walkccc/` | [walkccc/LeetCode](https://github.com/walkccc/LeetCode) at `9b85aa1`: C++ and Java solutions |
| `doocs/` | The files `Solution*` and `README_EN.md` in `solution/*/*/` of [doocs/leetcode](https://github.com/doocs/leetcode) at `0514d2f`: statements, and solutions in all languages |

Then, with Docker running:

    cd scripts/leetcode
    node convert.js ../../data/sources /tmp/converted.json
    node verify.js ../../data/sources /tmp/converted.json ../../data/leetcode.json
    node classics/build.js ../../data/sources ../../data/leetcode.json
    node classics/build.js ../../data/sources ../../data/leetcode.json --auto
    (cd ../../../code-dex-evaluator-service && npm run build)
    node classics/tablesBuild.js ../../data/sources ../../data/leetcode.json
    node classics/build.js ../../data/sources ../../data/leetcode.json --paid
    node classics/tablesBuild.js ../../data/sources ../../data/leetcode.json --paid
    node classics/scriptsBuild.js ../../data/sources ../../data/leetcode.json
    node classics/framesBuild.js ../../data/sources ../../data/leetcode.json
    node classics/shellBuild.js ../../data/sources ../../data/leetcode.json

Each step adds its problems to the file. Together they are 4,156, all with their number on LeetCode:

| Step | Problems | From |
|---|---|---|
| `verify.js` | 2,227 | Tests of the dataset |
| `build.js` | 281 | Described by hand, below |
| `build.js --auto` | 720 | Tests made from the constraints of the statement |
| `tablesBuild.js` | 104 | Tables made from the statement, for SQL, MySQL and Pandas |
| `build.js --paid` | 519 | Problems that LeetCode sells, with our own statements and examples |
| `tablesBuild.js --paid` | 218 | The same for those about databases |
| `scriptsBuild.js` | 67 | Problems about JavaScript itself, for JavaScript and TypeScript. LeetCode sells 30 of them |
| `framesBuild.js` | 16 | "Introduction to Pandas", only for Pandas, and one that asks for a function in SQL. The statements are our own, from `frameSpecs.js` |
| `shellBuild.js` | 4 | Problems about files, for Bash |

Add a number to the end of the second command to try only the first few problems, or slugs to the end of
the others to build only those: separated by commas for `build.js`, and by spaces for `tablesBuild.js`, `scriptsBuild.js`, `framesBuild.js` and `shellBuild.js`.

What is left out: problems that are newer than the downloads. `--auto` and `--paid` write what they refuse, and why, to `<file>.refused.json`.

Almost all problems have all seven languages, or SQL, MySQL and Pandas. The exceptions: those about JavaScript itself, those of
"Introduction to Pandas", the four for Bash, and nine with threads, which have C++, Java and Python. JavaScript has no threads that share
variables, and solutions in C and Go can't import what they need for them.

## Those without tests in the dataset

`classics` has them:

| File | What it has |
|---|---|
| `specs.js` | The signature, checker and tests of 151 problems, and those of the files below: those that the study plans name, and one that is too large for the dataset. The tests are generated, always the same |
| `designs.js` | The same for 69 more problems with a class to write |
| `companySpecs.js` | The same for 32 more problems, most of which companies often ask |
| `adapters.js`, `specials.js` | The code between a solution and an ordinary driver, such as one that calls a class or makes a cycle |
| `naryTrees.js`, `nestedLists.js`, `hiddenApis.js` | The same for trees whose nodes have any number of children, for lists in lists, and for problems with functions that only CodeDex has, such as `guess` |
| `moreSpecs.js`, `structureSpecs.js` | The same for the last ones: hidden objects, trees and classes with a twist, random answers, and threads. Also for those of them that LeetCode sells |
| `nodeKinds.js`, `moreSpecials.js`, `hiddenObjects.js`, `threads.js` | The code between their solutions and the driver: nodes with other fields, such as those of a quad tree, objects that a solution may only ask, such as a robot, and calls from several threads |
| `checkers.js`, `customChecker.js` | How to compare answers when several are right |
| `manyAnswers.js` | The same for problems of `auto.js`, by their slug |
| `hints.js` | What `auto.js` can't read from a statement: how to make inputs, how large they may be, and mistakes in the text |
| `pairs.js`, `pairs/` | Our own solutions of problems where nobody published one: a fast and a simple one in Python |
| `own.js` | Our own statements of the 29 problems that LeetCode sells and the study plans need |
| `paid/`, `paid.js` | Our own statements of the other problems that LeetCode sells |
| `paidSpecs.js` | Like `specs.js`, for those of them that `auto.js` can't describe |
| `solutions/` | Our own solutions where no public one works, mostly in C |
| `rules.js`, `auto.js` | Reads the constraints of a statement, and makes tests that keep to them |
| `tables.js`, `tableRules.js` | Reads the tables of a statement and makes others like them. The rules say what a problem promises about its tables |
| `tableSolutions.js` | Our own queries where too few are public |
| `dynamicTables.js` | Six problems about tables that need more: columns that differ from test to test, parameters, or the order of the rows |
| `scriptSpecs.js` | The start code, input, calls and tests of the 67 problems about JavaScript itself |
| `shellSpecs.js` | The files, solutions and wrong attempts of the four problems for Bash |
| `scriptDriver.js` | The code around their solutions, with a simulated clock |
| `sources.js` | Finds the files of a problem in the downloads |

`build.js` runs every solution in every language against every test. The expected output is the answer
that most agree with, and the examples have to give what the statement says. It prints each solution
that disagrees: those left are broken themselves, or need a library that isn't here, such as `sortedcontainers`.
With `--auto` it is stricter, because nobody looked at the tests: three languages have to agree about each
test, and a problem is refused if solutions disagree about more than a tenth of them. For problems in `pairs/`, the simple solution
tries everything and only sees small tests. If the fast one gives the same answers there, it is trusted with the large ones.
A hint can also say that two languages are enough, or that a published solution is broken.
Tests with more than 1 MB of output don't work, because the judge stops the program.

Where nobody published a solution, mostly in C, the code around solutions is checked as described below. For a class,
that is a simple one whose methods return an argument or a fixed value. Problems with code of their own around the solution need a right solution in each language.

`tablesBuild.js` runs the queries in the real MySQL, PostgreSQL and Pandas of the evaluator. At least two
solutions have to agree, and all three languages have to read the tables of each test in the same way.
If a solution depends on the order of the rows where the statement doesn't say so, that test is dropped.

`framesBuild.js` runs our solution and the published ones in the real Pandas, and in MySQL and PostgreSQL if the problem is also for them. They have to agree about every test, and what users start with has to fail.

`scriptsBuild.js` runs every solution in the real Node.js of the evaluator, as TypeScript and without its types.
At least two have to agree about every test, and what users start with has to fail. These problems get functions,
promises and timers: a line of the input is JSON, or code such as `(a, b) => a + b`. All timers and dates come from a clock
that jumps from one timer to the next. So a test that sleeps for a second takes no time, and a slow computer changes no answer.

`shellBuild.js` runs our solution and the published one in the real Bash of the evaluator. They have to agree about every test, and wrong attempts have to fail.

To add a problem, describe it in `specs.js` and run this. It says which languages still need a solution.

### Problems that LeetCode sells

With `--paid` and in `scriptsBuild.js`, nothing of LeetCode's text gets into the result but the title, the names in the code and limits
such as `1 <= n <= 100`. Its examples are only for checking solutions: ours come from the generated tests, or are written by hand for JavaScript.
A problem without a statement in `paid/` is refused. To add one:

    # slug-of-the-problem
    What the problem asks, in your own words. Don't copy or rephrase single sentences of the original.
    ! Each constraint that isn't only a formula

### Input and output of classes

    2            the arguments of the constructor
    3            the number of calls
    put 1 10     one call per line, with lists like [1,2]
    get 1
    get 2

prints `[null,10,-1]`, with `null` for calls that return nothing.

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

`convert.js` leaves out decimal answers, in-place methods, class design problems, and problems
with several right answers. The few of those that don't say so clearly have a checker in `checkers.js`.
Many of them come from `classics`.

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
