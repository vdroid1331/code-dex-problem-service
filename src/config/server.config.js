const dotenv = require('dotenv');

dotenv.config();

module.exports = {
    PORT: process.env.PORT || 3000,
    ATLAS_DB_URL: process.env.ATLAS_DB_URL ,
    LOG_DB_URL: process.env.LOG_DB_URL,
    INTERNAL_API_KEY: process.env.INTERNAL_API_KEY,
    NODE_ENV: process.env.NODE_ENV || "development"
}