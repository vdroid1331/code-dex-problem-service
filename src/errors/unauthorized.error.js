const BaseError = require('./base.error');
const { StatusCodes } = require('http-status-codes');

class Unauthorized extends BaseError {
    constructor() {
        super("Unauthorized", StatusCodes.UNAUTHORIZED, `You are not allowed to access this resource`, {});
    }
}

module.exports = Unauthorized;
