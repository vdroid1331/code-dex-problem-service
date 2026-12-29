const { Queue } = require('bullmq');
const { VALIDATION_JOB, VALIDATION_QUEUE, validationJobSchema } = require('codedex-shared/contracts');

const { redis } = require('../config/auth');

const queue = new Queue(VALIDATION_QUEUE, { connection: redis });

async function addValidationJobs(jobs) {
    await queue.addBulk(jobs.map(job => ({
        name: VALIDATION_JOB,
        data: validationJobSchema.parse(job),
        opts: {
            jobId: `${job.validationId}-${job.language}`,
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: { count: 200 },
            removeOnFail: { count: 200 }
        }
    })));
}

module.exports = addValidationJobs;
