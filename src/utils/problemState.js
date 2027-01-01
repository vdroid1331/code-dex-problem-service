const { LANGUAGE_INFO } = require('codedex-shared/contracts');
const { ForbiddenError, hasPermission } = require('codedex-shared/server');

const { findSignature } = require('../drivers');
const { findMissingInQuestion } = require('./question');
const slugify = require('./slugify');

/** Who can read a problem: everyone, once it was published. Archived ones stay, because submissions refer to them. */
const LISTED = { status: 'published' };
const READABLE = { $or: [LISTED, { status: 'archived', publishedVersion: { $exists: true } }] };
const isReadable = ({ status, publishedVersion }) => status === 'published' || (status === 'archived' && publishedVersion !== undefined);
/** Problems with code. Most were saved before there were other kinds */
const CODE = { kind: { $in: [null, 'code'] } };
const takesCode = ({ kind }) => CODE.kind.$in.includes(kind ?? null);
/** Nobody expects machine learning in an interview about algorithms, or as the problem of the day. And to design classes takes longer. All of those have one of these tags. */
const GENERAL = { tags: { $nin: ['Machine Learning', 'Low-Level Design', 'Design Patterns', 'Data Engineering', 'AI Engineering', 'Forward Deployed', 'Mobile Development', 'Software Engineering', 'Backend'] } };
/** Also by contests, which show a problem that nobody else can read yet. */
const isUsable = problem => problem.status === 'reserved' || isReadable(problem);

/** At least their own problems. */
function checkMayEdit(user) {
    if(!hasPermission(user, 'problem:update:own') && !hasPermission(user, 'problem:update:any')) throw new ForbiddenError();
}

/** What the panel edits, from a problem that was added by a script. */
function toContent(problem) {
    const { _id, kind, question, title, slug, difficulty, tags, companies, description, editorial, checklist, checker, limits, signature, codeStubs, solutions } = problem;
    return {
        kind: kind ?? 'code',
        ...(question && { question }),
        title,
        slug: slug ?? slugify(title) ?? `problem-${_id}`,
        difficulty,
        tags: (tags ?? []).filter(Boolean),
        companies: companies ?? [],
        description,
        editorial: editorial ?? '',
        checklist: checklist ?? [],
        checker: checker ?? { type: 'exact' },
        limits: limits ?? {},
        ...(signature && { signature }),
        codeStubs: (codeStubs ?? []).map(({ language, startSnippet = '', userSnippet = '', endSnippet = '' }) => ({ language, startSnippet, userSnippet, endSnippet })),
        solutions: (solutions ?? []).map(({ language, code }) => ({ language, code }))
    };
}

/** Versions from before kinds, companies, checklists or signatures were saved have none. The code often tells the signature. */
function withSignature(older) {
    const content = { kind: 'code', companies: [], checklist: [], ...older };
    if(!takesCode(content)) return content;
    const signature = content.signature ?? findSignature(content.codeStubs);
    return signature ? { ...content, signature } : content;
}

const toTests = problem => problem.testCases.map(({ input, output, isSample }) => ({ input, output, isSample: Boolean(isSample) }));

/** What has to be done before a version can be published, in words for its author. */
function findMissing({ content, testStats, validation }, enabledLanguages) {
    if(!takesCode(content)) return findMissingInQuestion(content);
    const missing = [];
    if(content.checklist?.some(point => !point.trim())) missing.push('Write all points of the checklist');
    if(testStats.count === 0) missing.push('Add tests');
    else if(testStats.samples === 0) missing.push('Mark at least one test as a sample');
    const languages = content.codeStubs.map(({ language }) => language).filter(language => enabledLanguages.includes(language));
    if(languages.length === 0) missing.push('Add the code for at least one language that is turned on');
    const solved = languages.filter(language => content.solutions.some(solution => solution.language === language));
    for(const language of languages) if(!solved.includes(language)) missing.push(`Add a reference solution in ${LANGUAGE_INFO[language].name}`);

    const isAccepted = language => validation?.kind === 'check' && validation.results.some(result => result.language === language && result.verdict === 'AC');
    const unchecked = solved.filter(language => !isAccepted(language));
    if(testStats.count > 0 && unchecked.length > 0) missing.push(`Check the reference solutions: ${unchecked.map(language => LANGUAGE_INFO[language].name).join(', ')} not accepted yet`);
    return missing;
}

module.exports = { checkMayEdit, CODE, findMissing, GENERAL, isReadable, isUsable, LISTED, READABLE, takesCode, toContent, toTests, withSignature };
