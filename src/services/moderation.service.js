const { REPORT_STATUSES } = require('codedex-shared/contracts');
const { BadRequestError, checkPermissions, ConflictError, ForbiddenError, NotFoundError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');

const OBJECT_ID = /^[0-9a-f]{24}$/;
const ABOUT_LENGTH = 100;

/** Reports from users, and what moderators do about them. */
class ModerationService {

    constructor({ moderationRepository, discussionRepository, discussionService, audit, notify }) {
        this.moderationRepository = moderationRepository;
        this.discussionRepository = discussionRepository;
        this.discussionService = discussionService;
        this.audit = audit;
        this.notify = notify;
    }

    async report(user, type, id, { reason, text }) {
        const { _id, postId = _id, authorId, authorName, title, body } = await this.discussionService.readWritten(user, type, id);
        if(authorId === user.id) throw new ForbiddenError('You can\'t report yourself');
        const report = { userName: user.username ?? user.id, reason, text, at: new Date() };
        const isAdded = await this.moderationRepository.addReport({ _id, type, postId, authorId, authorName, title, body }, user.id, report);
        if(!isAdded) throw new ConflictError('You have already reported this');
    }

    async listReports(user, query) {
        checkPermissions(user, 'discussion:moderate');
        const { page, limit } = parsePagination(query);
        const { status = 'open' } = query;
        if(!REPORT_STATUSES.includes(status)) throw new BadRequestError(`status has to be one of ${REPORT_STATUSES.join(', ')}`);
        const { items, total } = await this.moderationRepository.listCases(status, { skip: (page - 1) * limit, limit });
        return { cases: items.map(toCase), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    }

    async decide(user, id, { decision, warning }) {
        checkPermissions(user, 'discussion:moderate');
        const reported = OBJECT_ID.test(id) ? await this.moderationRepository.getCase(id) : null;
        if(!reported) throw new NotFoundError('Report', id);
        const { type, authorId, authorName, status } = reported;
        if(authorId === user.id) throw new ForbiddenError('Somebody else has to decide about what you wrote');
        if(status === 'closed') throw new ConflictError('Somebody has already decided about this');

        await this.audit({
            actorId: user.id, action: decision === 'hide' ? `${type}.hide` : 'report.dismiss', target: `${type}:${id}`,
            after: { authorId, authorName, ...(warning && { warning }) }, ip: user.ip
        });
        if(decision === 'hide') await this.discussionRepository.update(type, id, { isHidden: true }); // if it still exists
        const closed = await this.moderationRepository.closeCase(id, { decision, ...(warning && { warning }), decidedBy: user.username ?? user.id });
        if(!closed) throw new ConflictError('Somebody has already decided about this');
        if(warning) await this.moderationRepository.addWarning({ userId: authorId, text: warning, about: toAbout(reported) });
        if(decision === 'hide' || warning) this.#tell(reported, decision === 'hide' ? 'hidden' : 'warned');
        return toCase(closed);
    }

    /** Without a report, or to show it again. */
    async setHidden(user, type, id, { isHidden }) {
        checkPermissions(user, 'discussion:moderate');
        const target = await this.discussionService.readWritten(user, type, id);
        if(target.authorId === user.id) throw new ForbiddenError('Somebody else has to decide about what you wrote');
        await this.audit({
            actorId: user.id, action: `${type}.${isHidden ? 'hide' : 'show'}`, target: `${type}:${id}`,
            before: { isHidden: target.isHidden }, after: { isHidden, authorId: target.authorId, authorName: target.authorName }, ip: user.ip
        });
        await this.discussionRepository.update(type, id, { isHidden });
        if(target.isHidden !== isHidden) this.#tell({ ...target, type }, isHidden ? 'hidden' : 'shown');
    }

    #tell({ _id, type, postId = _id, authorId, ...text }, action) {
        this.notify(authorId, { kind: 'moderation', action, type, postId: String(postId), about: toAbout(text) });
    }

    /** Those the user has not confirmed yet, the oldest first. */
    async listWarnings(user, query) {
        const { page, limit } = parsePagination(query);
        const { items, total } = await this.moderationRepository.listUnseenWarnings(user.id, { skip: (page - 1) * limit, limit });
        return {
            warnings: items.map(({ _id, text, about, createdAt }) => ({ id: String(_id), text, about, createdAt: createdAt.toISOString() })),
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        };
    }

    async markWarningSeen(user, id) {
        if(!OBJECT_ID.test(id) || !await this.moderationRepository.markWarningSeen(user.id, id)) throw new NotFoundError('Warning', id);
    }
}

const toAbout = ({ title, body }) => (title ?? body).slice(0, ABOUT_LENGTH);

function toCase({ _id, type, postId, authorId, authorName, title, body, status, count, reports, reportedAt, decision, warning, decidedBy, decidedAt }) {
    return {
        id: String(_id), type, postId: String(postId), authorId, authorName, title, body, status, count,
        reports: reports.map(({ userName, reason, text, at }) => ({ userName, reason, text, at: at.toISOString() })),
        reportedAt: reportedAt.toISOString(),
        ...(decision && { decision, warning, decidedBy, decidedAt: decidedAt.toISOString() })
    };
}

module.exports = ModerationService;
