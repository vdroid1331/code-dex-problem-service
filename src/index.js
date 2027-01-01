const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { errorHandler, healthHandler, requestLogger } = require('codedex-shared/server');

const db = require('./config/db.config');
const logger = require('./config/logger');
const { PORT, TRUST_PROXY } = require('./config/server.config');
const apiRouter = require('./routes');
const adminProblemRouter = require('./routes/v1/adminProblems.routes');
const { Problem } = require('./models');
const { ProblemVersionRepository } = require('./repositories');
const internalRouter = require('./routes/internal.routes');
const { IMAGES_FOLDER } = require('./utils/localImages');


const app = express();
app.set('trust proxy', TRUST_PROXY);

app.use(requestLogger(logger));

app.get('/health', healthHandler({ mongo: db.ping }));

app.use(cors())

// Before the parsers below, because they only take small bodies
app.use('/api/v1/admin/problems', adminProblemRouter);
app.use('/internal', internalRouter);

// A whole project is larger than anything else. After this, the parser below leaves the body alone
app.use('/api/v1/projects/:slug/workspace', bodyParser.json({ limit: '6mb' }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.text());


// If any request comes and route starts with /api, we map it to apiRouter
app.use('/api', apiRouter);

// Images in problem statements
app.use('/images', express.static(IMAGES_FOLDER, {
    index: false,
    maxAge: '1d',
    setHeaders: (res) => {
        // An SVG opened on its own is a page, so don't let it run or load anything
        res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
        res.set('X-Content-Type-Options', 'nosniff');
    }
}), (req, res) => res.sendStatus(404));


app.get('/ping', (req, res) => {
    return res.json({message: 'Problem Service is alive'});
});

// last middleware if any error comes
app.use(errorHandler(logger));

async function start() {
    await db.connect();
    // Everything from before problems had a status was public
    await Problem.updateMany({ status: { $exists: false } }, { status: 'published' });
    await new ProblemVersionRepository().addMissingNumbers();
    app.listen(PORT, () => logger.info(`Listening on port ${PORT}`));
}

start().catch(error => {
    logger.error({ err: error }, 'Could not start');
    process.exit(1);
});
