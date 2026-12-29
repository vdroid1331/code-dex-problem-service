const { ReportCase, Warning } = require('../models');

const MAX_SHOWN_REPORTS = 50;

/** Reports, and warnings to users. */
class ModerationRepository {

    getCase(id) {
        return ReportCase.findById(id).lean();
    }

    /** Returns false if this user has reported it before. `target` is what was reported, as it is now. */
    async addReport({ _id, ...target }, reporterId, report) {
        const isNew = { _id, reporterIds: { $ne: reporterId } };
        const remember = { $push: { reporterIds: reporterId } };
        const added = await ReportCase.updateOne({ ...isNew, status: 'open' }, {
            $push: { ...remember.$push, reports: { $each: [report], $position: 0, $slice: MAX_SHOWN_REPORTS } },
            $inc: { count: 1 },
            $set: { reportedAt: report.at }
        });
        if(added.matchedCount) return true;

        const opened = { ...target, status: 'open', reports: [report], count: 1, reportedAt: report.at };
        const reopened = await ReportCase.updateOne({ ...isNew, status: 'closed' }, {
            ...remember, $set: opened, $unset: { decision: 1, warning: 1, decidedBy: 1, decidedAt: 1 }
        });
        if(reopened.matchedCount) return true;

        try {
            await ReportCase.create({ _id, ...opened, reporterIds: [reporterId] });
            return true;
        } catch(error) {
            if(error.code !== 11000) throw error;
            // Either by this user, or someone else was first just now
            if(await ReportCase.exists({ _id, reporterIds: reporterId })) return false;
            return this.addReport({ _id, ...target }, reporterId, report);
        }
    }

    async listCases(status, { skip, limit }) {
        const sort = status === 'open' ? { reportedAt: -1, _id: -1 } : { decidedAt: -1, _id: -1 };
        const [items, total] = await Promise.all([
            ReportCase.find({ status }).select('-reporterIds').sort(sort).skip(skip).limit(limit).lean(),
            ReportCase.countDocuments({ status })
        ]);
        return { items, total };
    }

    /** Returns null if somebody else has already decided. */
    closeCase(id, decision) {
        return ReportCase.findOneAndUpdate({ _id: id, status: 'open' }, { $set: { ...decision, status: 'closed', decidedAt: new Date() } }, { returnDocument: 'after' }).lean();
    }

    async addWarning(warning) {
        await Warning.create(warning);
    }

    async listUnseenWarnings(userId, { skip, limit }) {
        const filter = { userId, seenAt: null };
        const [items, total] = await Promise.all([
            Warning.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit).lean(),
            Warning.countDocuments(filter)
        ]);
        return { items, total };
    }

    async markWarningSeen(userId, id) {
        const { matchedCount } = await Warning.updateOne({ _id: id, userId }, { seenAt: new Date() });
        return matchedCount > 0;
    }
}

module.exports = ModerationRepository;
