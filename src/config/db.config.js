const mongoose = require('mongoose');

const { ATLAS_DB_URL } = require('./server.config');

module.exports = {
    connect: () => mongoose.connect(ATLAS_DB_URL),
    ping: () => mongoose.connection.db.admin().ping()
};
