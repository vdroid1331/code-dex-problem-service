const { Queue } = require('bullmq');
const { NOTIFICATION_JOB, NOTIFICATION_QUEUE, notificationJobSchema } = require('codedex-shared/contracts');
const { randomUUID } = require('crypto');

const { redis } = require('../config/auth');
const logger = require('../config/logger');

const queue = new Queue(NOTIFICATION_QUEUE, {
    connection: redis,
    defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: true, removeOnFail: { count: 200 } }
});

/** Tells a user something, through the auth service. Never fails and need not be waited for: what it is about has already happened. */
async function notify(userId, content) {
    try {
        await queue.add(NOTIFICATION_JOB, notificationJobSchema.parse({ key: randomUUID(), userIds: [userId], content }));
    } catch(error) {
        logger.error({ err: error, kind: content.kind }, 'could not send a notification');
    }
}

module.exports = notify;
