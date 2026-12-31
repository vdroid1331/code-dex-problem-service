// The sample problem about a file, for Bash. The input of a test is what the file contains.
const { scriptStart } = require('codedex-shared/contracts');

const slugify = require('../../src/utils/slugify');

const SAMPLES = 2;
const FILE = 'access.log';

/** 1,500 visits, of which every seventh fails. */
const manyVisits = Array.from({ length: 1500 }, (_, i) => `/page/${(i * i) % 37} ${i % 7 === 0 ? 500 + (i % 4) : [200, 301, 404][i % 3]}`);
/** The answer without a script, to check it. */
function countFailures(lines) {
    const counts = new Map();
    for(const [page, status] of lines.map(line => line.split(' '))) if(Number(status) >= 500) counts.set(page, (counts.get(page) ?? 0) + 1);
    return [...counts].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).map(([page, count]) => `${count} ${page}`).join('\n');
}

const inputs = [
    ['/home 200', '/cart 500', '/home 503', '/cart 502', '/help 404'],
    ['/a 200', '/b 404'],
    ['/only 599'],
    ['/b 500', '/a 500', '/c 501', '/c 500'],
    ['/500 200', '/x/500 499', '/shop?id=500 500'],
    manyVisits
];

const problem = {
    title: 'Pages That Fail',
    difficulty: 'easy',
    tags: ['Shell'],
    companies: ['Initech'],
    description: `
A web server writes a line into \`${FILE}\` for every visit: the page, a space, and the status of its answer.

\`\`\`
/home 200
/cart 500
/home 503
/cart 502
/help 404
\`\`\`

A visit failed if its status is 500 or more. Write a Bash script that prints how often each page failed: the number, a space, and the page.
The page that failed most comes first. If two failed as often, the one that is first in the alphabet comes first. Pages that never failed are left out.

For the file above, the answer is:

\`\`\`
2 /cart
1 /home
\`\`\`

### Constraints

- The file has between 1 and 1,500 lines
- Pages contain no spaces, and a status is between 100 and 599
`,
    editorial: `\`awk\` splits each line into \`$1\` and \`$2\`, and can count in an array whose keys are the pages. It goes through that array in any order, so \`sort\` comes after it: \`-k1,1nr\` sorts by the number, the largest first, and \`-k2\` by the page if the numbers are the same.

A pattern such as \`grep 5\` is not enough, because the name of a page can have a 5, too.`,
    codeStubs: [{ language: 'BASH', startSnippet: scriptStart(FILE), userSnippet: `# Read ${FILE}, and print how often each page failed\n`, endSnippet: '' }],
    testCases: inputs.map((lines, i) => ({ input: lines.join('\n'), output: countFailures(lines), isSample: i < SAMPLES }))
};

module.exports = [{
    problem: { ...problem, slug: slugify(problem.title) },
    solutions: { BASH: `awk '$2 >= 500 { failed[$1]++ } END { for (page in failed) print failed[page], page }' ${FILE} | sort -k1,1nr -k2` }
}];
