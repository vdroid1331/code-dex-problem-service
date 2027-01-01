const { randomUUID } = require('crypto');
const { isDeepStrictEqual } = require('util');

const { kindOf, LANGUAGE_INFO, MAX_TESTS, MAX_TESTS_BYTES, PROBLEM_STATUSES } = require('codedex-shared/contracts');
const { addDriverCode, BadRequestError, checkPermissions, ConflictError, currentRequestId, ForbiddenError, hasPermission } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');
const parseFilter = require('../utils/problemFilter');
const { generateCode, toGeneratorProgram } = require('../drivers');
const { checkMayEdit, findMissing, takesCode, toContent, toTests, withSignature } = require('../utils/problemState');
const slugify = require('../utils/slugify');

const PREVIEW_LENGTH = 300;
const clip = text => text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;

const START_STATEMENT = `Describe the problem here.

### Example 1

- Input: \`\`
- Output: \`\`

### Constraints

- 
`;
/** What a new problem without code starts with. */
const START_QUESTIONS = {
    choice: { type: 'options', options: [{ text: '', isRight: true }, { text: '', isRight: false }], hasSeveral: false, isShuffled: true },
    written: { type: 'written', checklist: [''] },
    page: { type: 'page', library: 'none', files: { html: '', css: '', js: '' }, solution: { html: '', css: '', js: '' }, setup: '', tests: [{ name: '', code: '' }] }
};

const EMPTY = { tags: [], companies: [], editorial: '', checklist: [], checker: { type: 'exact' }, limits: {}, codeStubs: [], solutions: [] };

/** How many tests the AI service gets to see. */
const SOURCE_TESTS = 10;

/**
 * Problems as their authors see them. Every change makes a new version. Users see the published
 * one, so nothing they solve changes until a version was checked and published.
 */
class AdminProblemService {

    /**
     * @param problemRepository reads the problem itself
     * @param versionRepository
     * @param audit writes to the audit log, or throws
     * @param addValidationJobs puts jobs into ValidationQueue
     * @param readSettings tells which languages are turned on
     */
    constructor({ problemRepository, versionRepository, audit, addValidationJobs, readSettings }) {
        this.problemRepository = problemRepository;
        this.versionRepository = versionRepository;
        this.audit = audit;
        this.addValidationJobs = addValidationJobs;
        this.readSettings = readSettings;
    }

    async list(user, query) {
        checkMayEdit(user);
        const { page, limit } = parsePagination(query);
        const filter = parseFilter({ search: query.search, difficulty: query.difficulty, tag: query.tag, kind: query.kind });
        if(query.status === 'changed') {
            filter.status = { $in: ['reserved', 'published'] };
            filter.$expr = { $gt: ['$latestVersion', '$publishedVersion'] };
        } else if(query.status) {
            if(!PROBLEM_STATUSES.includes(query.status)) throw new BadRequestError('There is no such status');
            filter.status = query.status;
        }
        if(!hasPermission(user, 'problem:update:any') || query.own === 'true') filter.authorId = user.id;

        const { problems, total } = await this.versionRepository.listProblems(filter, { skip: (page - 1) * limit, limit });
        return {
            problems: problems.map(({ _id, number, title, slug, difficulty, kind, status, authorId, latestVersion, publishedVersion, updatedAt }) => ({
                id: String(_id), number, title, slug, difficulty, kind, status, authorId, updatedAt,
                hasChanges: ['reserved', 'published'].includes(status) && latestVersion > publishedVersion
            })),
            pagination: toPagination(page, limit, total)
        };
    }

    async create(user, { title, kind, draft }) {
        checkPermissions(user, 'problem:create');
        const question = START_QUESTIONS[kind];
        const id = await this.#create(user, {
            ...EMPTY, kind, title, slug: await this.#freeSlug(title), difficulty: 'easy', description: question ? 'Write the question here.' : START_STATEMENT,
            ...(question && { question }), ...(draft && fromDraft(draft))
        });
        return this.get(user, id);
    }

    /** Many questions from a file. Those that lack nothing can be published at once. */
    async importQuestions(user, { questions, isPublished }) {
        checkPermissions(user, 'problem:create', ...(isPublished ? ['problem:publish'] : []));
        const known = await this.versionRepository.findTitles(questions.map(({ title }) => title));
        const result = { created: 0, published: 0, skipped: [], incomplete: [] };
        for(const { slug, ...rest } of questions) {
            if(known.has(rest.title)) {
                result.skipped.push(rest.title);
                continue;
            }
            known.add(rest.title);
            const id = await this.#create(user, { ...EMPTY, ...rest, slug: await this.#freeSlug(slug ?? rest.title), kind: kindOf(rest.question) });
            result.created++;
            const { missing } = await this.get(user, id);
            if(missing.length > 0) result.incomplete.push({ id, title: rest.title, missing });
            else if(isPublished) {
                await this.changeStatus(user, id, { baseVersion: 1, status: 'published' });
                result.published++;
            }
        }
        return result;
    }

    async #create(user, content) {
        const id = this.versionRepository.newId();
        await this.audit({ actorId: user.id, action: 'problem.create', target: `problem:${id}`, after: { title: content.title, slug: content.slug }, ip: user.ip });
        const problem = await this.versionRepository.createProblem(id, content, user.id);
        await this.versionRepository.addVersion({ problemId: problem._id, number: 1, actorId: user.id, action: 'create', content, tests: [] });
        await this.versionRepository.updateProblem(problem._id, { latestVersion: 1 });
        return problem.id;
    }

    async #freeSlug(title) {
        const base = slugify(title) ?? 'problem';
        for(const slug of [base, ...Array.from({ length: 20 }, (_, i) => `${base}-${i + 2}`)]) {
            const isFree = await this.versionRepository.checkSlugIsFree(slug).then(() => true, () => false);
            if(isFree) return slug;
        }
        return `${base}-${randomUUID().slice(0, 8)}`;
    }

    async get(user, id) {
        const { problem, latest } = await this.#open(user, id);
        const { languages } = await this.readSettings();
        const { count, samples, bytes } = latest.testStats;
        return {
            id: problem.id,
            status: problem.status,
            authorId: problem.authorId,
            version: latest.number,
            publishedVersion: problem.publishedVersion,
            content: withSignature(latest.content),
            tests: { count, samples, bytes },
            validation: latest.validation && toValidation(latest.validation),
            missing: findMissing(latest, languages)
        };
    }

    async save(user, id, { baseVersion, content }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        if(content.slug !== latest.content.slug) await this.versionRepository.checkSlugIsFree(content.slug, problem._id);
        const old = withSignature(latest.content);
        if(content.kind !== old.kind) throw new BadRequestError('The kind of a problem can\'t be changed. Make a new one.');
        const changed = Object.keys(content).filter(name => !isDeepStrictEqual(content[name], old[name]));
        if(changed.length > 0) {
            const pick = from => Object.fromEntries(changed.map(name => [name, describe(from[name])]));
            await this.#change(user, problem, latest, 'save', { content, before: pick(old), after: pick(content) });
        }
        return this.get(user, id);
    }

    async listTests(user, id, query) {
        const { page, limit } = parsePagination(query);
        const { latest } = await this.#open(user, id);
        const tests = await this.versionRepository.getTests(latest.testsHash);
        const skip = (page - 1) * limit;
        return {
            tests: tests.slice(skip, skip + limit).map(({ input, output, isSample }, i) => ({
                index: skip + i, input: clip(input), output: clip(output), inputLength: input.length, outputLength: output.length, isSample
            })),
            pagination: toPagination(page, limit, tests.length)
        };
    }

    async getTest(user, id, index) {
        const { latest } = await this.#open(user, id);
        const tests = await this.versionRepository.getTests(latest.testsHash);
        return at(tests, index);
    }

    addTest(user, id, { baseVersion, test }) {
        return this.#changeTests(user, id, baseVersion, 'add-test', tests => ({ tests: [...tests, test], details: { test: tests.length + 1 } }));
    }

    changeTest(user, id, index, { baseVersion, test }) {
        return this.#changeTests(user, id, baseVersion, 'change-test', tests => {
            at(tests, index);
            return { tests: tests.with(index, test), details: { test: index + 1 } };
        });
    }

    deleteTest(user, id, index, { baseVersion }) {
        return this.#changeTests(user, id, baseVersion, 'delete-test', tests => {
            at(tests, index);
            return { tests: tests.toSpliced(index, 1), details: { test: index + 1 } };
        });
    }

    moveTest(user, id, index, { baseVersion, to }) {
        return this.#changeTests(user, id, baseVersion, 'move-test', tests => {
            const test = at(tests, index);
            at(tests, to);
            return { tests: tests.toSpliced(index, 1).toSpliced(to, 0, test), details: { test: index + 1, to: to + 1 } };
        });
    }

    importTests(user, id, { baseVersion, tests: added, replace }) {
        return this.#changeTests(user, id, baseVersion, 'import-tests', tests => ({
            tests: replace ? added : [...tests, ...added], details: { tests: added.length, replace }
        }));
    }

    async #changeTests(user, id, baseVersion, action, change) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        if(!takesCode(problem)) throw new BadRequestError('Only problems with code have tests');
        const { tests, details } = change(await this.versionRepository.getTests(latest.testsHash));
        checkSize(tests);
        await this.#change(user, problem, latest, action, { tests, before: { tests: latest.testStats.count }, after: { tests: tests.length, ...details } });
        return this.get(user, id);
    }

    async listVersions(user, id, query) {
        const { page, limit } = parsePagination(query);
        const { problem } = await this.#open(user, id);
        const { versions, total } = await this.versionRepository.listVersions(problem._id, { skip: (page - 1) * limit, limit });
        return {
            versions: versions.map(({ number, actorId, action, createdAt }) => ({
                version: number, actorId, action, createdAt, isPublished: number === problem.publishedVersion
            })),
            pagination: toPagination(page, limit, total)
        };
    }

    async getVersion(user, id, number) {
        const { problem } = await this.#open(user, id);
        const { content, testStats, testsHash } = await this.versionRepository.getVersion(problem._id, number);
        return { version: number, content, tests: { ...testStats, hash: testsHash } };
    }

    /** Makes a new version that is the same as an old one, so nothing is lost. */
    async restore(user, id, { baseVersion, version }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        const old = await this.versionRepository.getVersion(problem._id, version);
        if(old.content.slug !== latest.content.slug) await this.versionRepository.checkSlugIsFree(old.content.slug, problem._id);
        await this.#change(user, problem, latest, 'restore', {
            content: old.content, tests: await this.versionRepository.getTests(old.testsHash), before: { version: latest.number }, after: { version }
        });
        return this.get(user, id);
    }

    async changeStatus(user, id, { baseVersion, status }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        const from = problem.status;
        if(status === 'published' || status === 'reserved') checkPermissions(user, 'problem:publish');
        if(status === 'archived') checkPermissions(user, 'problem:archive');
        const isKnown = {
            draft: from === 'review' || from === 'reserved' || (from === 'archived' && !problem.publishedVersion),
            review: from === 'draft',
            // These two also again, for a newer version. What was public can't become a secret
            reserved: ['draft', 'review', 'reserved'].includes(from),
            published: true,
            archived: from !== 'archived'
        }[status];
        if(!isKnown) throw new ConflictError(`A problem can't go from ${from} to ${status}`);

        if(status === 'reserved' && !takesCode(problem)) throw new ConflictError('Contests only have problems with code');
        if(['review', 'reserved', 'published'].includes(status)) {
            const missing = findMissing(latest, (await this.readSettings()).languages);
            if(missing.length > 0) throw new ConflictError(`This problem isn't ready: ${missing.join('. ')}`, { missing });
        }

        const action = { draft: 'problem.reopen', review: 'problem.request-review', reserved: 'problem.reserve', published: 'problem.publish', archived: 'problem.archive' }[status];
        await this.audit({
            actorId: user.id, action, target: `problem:${id}`, ip: user.ip,
            before: { status: from, version: problem.publishedVersion }, after: { status, version: ['reserved', 'published'].includes(status) ? latest.number : problem.publishedVersion }
        });
        if(status === 'reserved' || status === 'published') {
            const { content, testsHash, number } = latest;
            const testCases = await this.versionRepository.getTests(testsHash);
            const fields = { ...content, testCases, status, publishedVersion: number };
            if(status === 'published') await this.versionRepository.publishProblem(problem._id, fields);
            // It gets its number when the contest is over. One from before would only leave a gap
            else await this.versionRepository.updateProblem(problem._id, { ...fields, $unset: { number: 1 } });
        } else {
            // Nobody has seen a reserved one, so it has no public version
            await this.versionRepository.updateProblem(problem._id, { status, ...(from === 'reserved' && { $unset: { publishedVersion: 1 } }) });
        }
        return this.get(user, id);
    }

    /** Runs the reference solutions on all tests, in every language that users can choose. */
    async check(user, id, { baseVersion }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        const enabled = (await this.readSettings()).languages;
        const has = (items, language) => items.some(item => item.language === language);
        const { codeStubs, solutions } = latest.content;
        const languages = enabled.filter(language => has(codeStubs, language) && has(solutions, language));
        if(languages.length === 0) throw new BadRequestError('Add a reference solution first');
        if(latest.testStats.count === 0) throw new BadRequestError('Add tests first');
        await this.#startValidation(user, problem, latest, 'check', languages);
        return this.get(user, id);
    }

    /** Runs one reference solution, and takes what it prints as the expected outputs. */
    async generateOutputs(user, id, { baseVersion, language }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        if(latest.testStats.count === 0) throw new BadRequestError('Add tests first');
        this.#toProgram(latest, language); // or refuse now
        await this.audit({
            actorId: user.id, action: 'problem.generate-outputs', target: `problem:${id}`, ip: user.ip, after: { language, version: latest.number }
        });
        await this.#startValidation(user, problem, latest, 'outputs', [language]);
        return this.get(user, id);
    }

    /** Runs code that makes inputs, then a reference solution on them. The problem gets what both have made as new tests. */
    async generateTests(user, id, { baseVersion, language, generators }) {
        const { problem, latest } = await this.#open(user, id, baseVersion);
        if(latest.testStats.count + generators.length > MAX_TESTS) throw new BadRequestError(`There can be at most ${MAX_TESTS} tests`);
        this.#toProgram(latest, language); // or refuse now
        await this.audit({
            actorId: user.id, action: 'problem.generate-tests', target: `problem:${id}`, ip: user.ip,
            after: { language, version: latest.number, tests: generators.map(({ purpose }) => purpose) }
        });
        await this.#startValidation(user, problem, latest, 'tests', [language], { generators });
        return this.get(user, id);
    }

    async #startValidation(user, problem, version, kind, languages, details = {}) {
        const id = randomUUID();
        await this.versionRepository.startValidation(version._id, {
            id, kind, actorId: user.id, startedAt: new Date().toISOString(), results: languages.map(language => ({ language })), ...details
        });
        await this.addValidationJobs(languages.map(language => ({
            validationId: id, problemId: problem.id, version: version.number, language, kind, requestId: currentRequestId()
        })));
    }

    #toProgram({ content }, language) {
        const solution = content.solutions.find(solution => solution.language === language);
        if(!solution) throw new BadRequestError(`There is no reference solution in ${LANGUAGE_INFO[language].name}`);
        return addDriverCode(content, language, solution.code);
    }

    /** For the evaluator. Includes the hidden tests. */
    async getValidationData(problemId, number, language) {
        const version = await this.versionRepository.getVersion(problemId, number);
        const { checker, limits, signature } = withSignature(version.content);
        const program = { ...this.#toProgram(version, language), checker, limits };
        const generators = version.validation?.generators;
        if(!generators) return { ...program, testCases: await this.versionRepository.getTests(version.testsHash) };
        return { ...program, testCases: [], generator: { code: toGeneratorProgram(signature, generators.map(({ code }) => code)), count: generators.length } };
    }

    /** For the AI service: what a model needs to know about the newest version. Nobody has to have published it. */
    async getSource(id) {
        const problem = await this.problemRepository.getProblem(id);
        if(!takesCode(problem)) throw new BadRequestError('This question takes no code');
        const latest = await this.versionRepository.getLatest(problem._id) ?? await this.#adopt(problem);
        const { title, difficulty, description, signature, codeStubs, solutions } = withSignature(latest.content);
        // Python is the easiest to read, and any other one works, too
        const usable = solutions.filter(({ language }) => codeStubs.some(stub => stub.language === language));
        const solution = usable.find(({ language }) => language === 'PYTHON') ?? usable[0];
        const tests = await this.versionRepository.getTests(latest.testsHash);
        return {
            title, difficulty, description, signature, solution, authorId: problem.authorId,
            testCases: tests.slice(0, SOURCE_TESTS).map(({ input, output }) => ({ input: clip(input), output: clip(output) }))
        };
    }

    /** From the evaluator, which may send the same result twice. */
    async saveValidationResult(problemId, number, { validationId, kind, outputs, tests: made, ...result }) {
        let { message, verdict } = result;
        const version = await this.versionRepository.getVersion(problemId, number);
        if(version.validation?.id !== validationId) return; // a newer one was started

        if(kind === 'tests' && made) return this.#addGenerated(problemId, version, made, result);
        if(kind === 'outputs' && verdict === 'AC') {
            const tests = await this.versionRepository.getTests(version.testsHash);
            const latest = await this.versionRepository.getLatest(problemId);
            const isDone = version.validation.results.some(({ verdict }) => verdict);
            if(isDone) return;
            if(latest.number !== number || outputs?.length !== tests.length) {
                verdict = 'IE';
                message = 'The problem was changed in the meantime, so its outputs were left alone. Try again.';
            } else {
                const generated = tests.map((test, i) => ({ ...test, output: outputs[i] }));
                checkSize(generated);
                // The version first: the panel stops asking once there is a result
                await this.#addVersion({ _id: problemId }, latest, { actorId: version.validation.actorId, action: 'generate-outputs', tests: generated });
                await this.versionRepository.saveValidationResult(problemId, validationId, { ...result, verdict, message });
                return;
            }
        }
        await this.versionRepository.saveValidationResult(problemId, validationId, { ...result, verdict, message });
    }

    /** Adds the tests that worked, and says what happened to the others. */
    async #addGenerated(problemId, version, made, result) {
        const { generators, ...validation } = version.validation;
        if(validation.results.some(({ verdict }) => verdict)) return;
        const latest = await this.versionRepository.getLatest(problemId);
        const old = await this.versionRepository.getTests(version.testsHash);
        const known = new Set(old.map(({ input }) => input.trimEnd()));
        const added = [], notes = [];
        for(const [i, { purpose, isSample }] of generators.entries()) {
            const { input, output, error = 'The judge did not run it' } = made[i] ?? {};
            if(input !== undefined && !known.has(input.trimEnd())) {
                known.add(input.trimEnd());
                added.push({ input, output, isSample });
            } else notes.push(`${purpose}: ${input === undefined ? error : 'There is already a test with this input'}`);
        }
        const tests = [...old, ...added];
        const problem = latest.number === version.number ? findSizeProblem(tests) : 'The problem was changed in the meantime, so no tests were added. Try again.';
        const count = problem ? 0 : added.length;
        const outcome = {
            ...result, verdict: count > 0 ? 'AC' : 'RE', passed: count, total: generators.length, message: (problem ? [problem] : notes).join('\n\n')
        };
        if(count > 0) {
            const value = { ...validation, results: [outcome] };
            await this.#addVersion({ _id: problemId }, latest, { actorId: validation.actorId, action: 'generate-tests', tests, validation: { value } });
        }
        await this.versionRepository.saveValidationResult(problemId, validation.id, outcome);
    }

    /** Finds a problem that this user may edit, with its newest version. */
    async #open(user, id, baseVersion) {
        checkMayEdit(user);
        const problem = await this.problemRepository.getProblem(id);
        if(!hasPermission(user, 'problem:update:any') && (!problem.authorId || problem.authorId !== user.id)) {
            throw new ForbiddenError('You can only change your own problems');
        }
        const latest = await this.versionRepository.getLatest(problem._id) ?? await this.#adopt(problem);
        if(baseVersion !== undefined && baseVersion !== latest.number) {
            throw new ConflictError('Somebody else changed this problem in the meantime. Load it again to go on.', { version: latest.number });
        }
        return { problem, latest };
    }

    /** The first version of a problem that was added by a script. */
    async #adopt(problem) {
        const isPublished = problem.status !== 'draft';
        const plain = problem.toObject();
        try {
            await this.versionRepository.addVersion({
                problemId: problem._id, number: 1, actorId: 'import', action: 'import', content: toContent(plain), tests: toTests(plain)
            });
        } catch(error) {
            if(!(error instanceof ConflictError)) throw error; // otherwise another request was faster
        }
        await this.versionRepository.updateProblem(problem._id, { latestVersion: 1, ...(isPublished && { publishedVersion: 1 }) });
        if(isPublished) problem.publishedVersion = 1;
        return this.versionRepository.getLatest(problem._id);
    }

    async #change(user, problem, latest, action, { content, tests, before, after }) {
        await this.audit({ actorId: user.id, action: `problem.${action}`, target: `problem:${problem.id}`, before, after, ip: user.ip });
        await this.#addVersion(problem, latest, { actorId: user.id, action, content, tests });
    }

    async #addVersion(problem, latest, { actorId, action, content = latest.content, tests, validation }) {
        const number = latest.number + 1;
        await this.versionRepository.addVersion({
            problemId: problem._id, number, actorId, action, content,
            tests: tests ?? await this.versionRepository.getTests(latest.testsHash),
            // Still counts if only the text has changed
            validation: validation ?? (latest.validation?.kind === 'check' ? { judgingHash: latest.judgingHash, value: latest.validation } : undefined)
        });
        const { title, slug, difficulty, tags, companies, description } = content;
        // Nobody but its authors can see a problem before it is published, so the list can show the newest state
        const isHidden = ['draft', 'review'].includes(problem.status);
        await this.versionRepository.updateProblem(problem._id, { latestVersion: number, ...(isHidden && { title, slug, difficulty, tags, companies, description }) });
    }
}

function findSizeProblem(tests) {
    if(tests.length > MAX_TESTS) return `There can be at most ${MAX_TESTS} tests`;
    const bytes = tests.reduce((sum, { input, output }) => sum + Buffer.byteLength(input) + Buffer.byteLength(output), 0);
    return bytes > MAX_TESTS_BYTES ? `The tests are larger than ${MAX_TESTS_BYTES / 1024 / 1024} MB` : null;
}

function checkSize(tests) {
    const problem = findSizeProblem(tests);
    if(problem) throw new BadRequestError(problem);
}

/** With the code around the solution in Python. The other languages need a solution first. */
function fromDraft({ solution, ...content }) {
    return {
        ...content,
        ...(content.signature.returns.startsWith('double') && { checker: { type: 'float', tolerance: 1e-5 } }),
        codeStubs: generateCode(content.signature).filter(({ language }) => language === 'PYTHON'),
        solutions: [{ language: 'PYTHON', code: solution }]
    };
}

function at(tests, index) {
    const test = tests[index];
    if(!test) throw new BadRequestError('There is no such test');
    return test;
}

/** Long texts don't belong in the audit log. The versions have them. */
const describe = value => {
    if(value === undefined) return null;
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return text.length > PREVIEW_LENGTH ? clip(text) : value;
};

const toValidation = ({ id, kind, startedAt, results }) => ({ id, kind, startedAt, results });
const toPagination = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

module.exports = AdminProblemService;
