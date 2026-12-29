/** A controller that answers with what `action` returns: the data, or { data, pagination }. */
const answer = (action, status = 200) => async (req, res, next) => {
    try {
        const { data, pagination } = await action(req) ?? {};
        res.status(status).json({ success: true, message: 'Done', error: {}, data: data ?? {}, ...(pagination && { pagination }) });
    } catch(error) {
        next(error);
    }
};

/** With their address, for the audit log. Undefined for guests. */
const userOf = req => req.user && { ...req.user, ip: req.ip };

module.exports = { answer, userOf };
