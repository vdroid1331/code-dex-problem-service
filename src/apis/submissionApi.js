const { REQUEST_ID_HEADER, userProgressSchema } = require('codedex-shared/contracts');
const { currentRequestId, ServiceUnavailableError, serviceTokenHeader } = require('codedex-shared/server');

const logger = require('../config/logger');
const { INTERNAL_API_KEY, SUBMISSION_SERVICE_URL } = require('../config/server.config');

/** The ids of the problems a user has solved, and of those they only tried. */
async function fetchProgress(userId) {
    try {
        const requestId = currentRequestId();
        const response = await fetch(`${SUBMISSION_SERVICE_URL}/internal/users/${encodeURIComponent(userId)}/progress`, {
            headers: { ...await serviceTokenHeader(INTERNAL_API_KEY, 'submission'), ...(requestId && { [REQUEST_ID_HEADER]: requestId }) },
            signal: AbortSignal.timeout(5000)
        });
        if(!response.ok) throw new Error(`The submission service answered ${response.status}`);
        return userProgressSchema.parse((await response.json()).data);
    } catch(error) {
        logger.error({ err: error }, 'could not fetch the progress of a user');
        throw new ServiceUnavailableError('submission service');
    }
}

module.exports = { fetchProgress };
