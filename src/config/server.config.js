const dotenv = require('dotenv');
const { envTypes, loadEnv } = require('codedex-shared/server');

dotenv.config();

module.exports = loadEnv({
    PORT: envTypes.port(3000),
    ATLAS_DB_URL: envTypes.mongoUrl(),
    INTERNAL_API_KEY: envTypes.internalKey()
});
