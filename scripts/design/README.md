# Problems about design

41 problems about the design of classes (low-level design, numbers from 17001), and the 23 design patterns of the "Gang of Four" with a small task each (from 17101), 24 about the logic of mobile apps (from 17151), and 12 that build small versions of the tools engineers use (from 17181). `npm run seed` adds all of them.

The tests call the methods of one class and compare what they return, as in LeetCode's design problems. They can't see which classes somebody chose. For that, each problem has a checklist to tick and our design, with a class diagram, under Editorial. None of them is the problem of the day or in a practice interview.

## Add a problem

Each file in `source` has several, with `=====` between them:

    # Title
    medium | Strategy, Object-Oriented Programming
    class ParkingLot(int spaces)
    park(string plate) int
    free() int

    The statement, in Markdown. A block ```mermaid is a diagram.

    ## Sample
    [2]
    park KA1
    free

    ## Checklist
    - What a good design has

    ## Design
    The article about our design

    ## Python
    ```python
    ```

    ## Java
    ```java
    ```

    ## Tests
    ```js
    return [[[3], callsOf(r, 100, [[2, () => `park p${r.int(1, 9)}`], [1, () => 'free']])]];
    ```

- Files that begin with `p-` have the patterns, those with `q-` are about mobile apps, and those with `r-` about tools. The ones about mobile apps have a solution in Kotlin in place of the one in Java. Add problems at the end, or the numbers of the others change.
- A sample has the arguments of the constructor as JSON, and then one call per line. There can be several samples.
- The tests return `[arguments, calls, answers]` for each test. `r` chooses at random, always the same, and `callsOf(r, count, [[weight, makeCall], ...])` makes a list of calls. `answers` are only for what somebody else says is right.
- Parameters are `int`, `long`, `string`, and lists of them. Texts have no spaces. Methods return these, `bool` or nothing.

Then make `problems.json`, which needs Python 3, a JDK, and Docker with the image for Kotlin, which the evaluator makes when it starts:

    node scripts/design/build.js chess     # only checks those with "chess" in their name
    node scripts/design/build.js           # checks all, and writes the file
    node scripts/design/checkDrivers.js    # the code for the other languages. Needs Docker

All of them can also be written in Kotlin, which problems about a single function don't have yet. `kotlin.js` makes the code around it.

Our two solutions have to agree on every call of every test. Each method has to be called in a hidden test, and no method may always return the same.

## Where they come from

All statements, solutions and articles are our own. For some problems, the idea or the test data come from projects with the MIT license, which is in [LICENSES.md](LICENSES.md).
