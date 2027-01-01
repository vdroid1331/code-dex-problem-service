// Submits the reference solutions of the seeded problems, which all have to be accepted.
// All services have to be running, and `npm run seed` done. CHECK_TOKEN is an access token:
//   in codedex-auth-service: npm run --silent cli -- check-token
// Usage: CHECK_TOKEN=... npm run seed:check [-- <part>/<parts>]
// All of them take longer than the 15 minutes of a token, so check them in parts: 1/5, 2/5, and so on.
const { isJudged } = require('codedex-shared/contracts');

const { PORT } = require('../src/config/server.config');
const problems = [...require('./problems'), ...require('./tables'), ...require('./backend')];

const PROBLEMS_URL = `http://localhost:${PORT}/api/v1/problems`;
const SUBMISSIONS_URL = `${process.env.SUBMISSION_SERVICE_URL || 'http://localhost:3001'}/api/v1/submissions`;
const TIMEOUT_MS = 180000;
const AT_ONCE = 8; // or the last ones would spend their time in the queue
const AUTHORIZATION = { authorization: `Bearer ${process.env.CHECK_TOKEN}` };

async function request(url, options) {
    const response = await fetch(url, options);
    const body = await response.json();
    if(!response.ok) throw new Error(`${response.status} from ${url}: ${body.message}`);
    return body.data;
}

async function check(problem, language, code) {
    const { _id } = await request(`${PROBLEMS_URL}/${problem.slug}`);
    const { submissionId } = await request(SUBMISSIONS_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...AUTHORIZATION },
        body: JSON.stringify({ problemId: _id, language, code })
    });
    const deadline = Date.now() + TIMEOUT_MS;
    while(Date.now() < deadline) {
        const { status, passed, total, timeMs, message } = await request(`${SUBMISSIONS_URL}/${submissionId}`, { headers: AUTHORIZATION });
        if(isJudged(status)) {
            const ok = status === 'AC';
            console.log(`${ok ? 'ok  ' : 'FAIL'} ${language.padEnd(10)} ${problem.title}: ${status} (${passed}/${total}, ${timeMs} ms)`);
            if(!ok) console.log(message);
            return ok;
        }
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error(`No verdict for "${problem.title}" in ${language}`);
}

async function main([share = '1/1']) {
    const [part, parts] = share.split('/').map(Number);
    if(!(part >= 1 && part <= parts)) throw new Error('Usage: seed:check [-- <part>/<parts>], such as 2/5');
    const all = problems.flatMap(({ problem, solutions }) => Object.entries(solutions).map(([language, code]) => [problem, language, code]));
    const waiting = all.filter((_, i) => i % parts === part - 1);
    const results = [];
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while(waiting.length > 0) results.push(await check(...waiting.shift()));
    }));
    const accepted = results.filter(Boolean).length;
    console.log(`\n${accepted} of ${results.length} accepted`);
    process.exitCode = accepted === results.length ? 0 : 1;
}

main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exit(1);
});
