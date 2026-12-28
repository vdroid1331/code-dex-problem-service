const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const { PORT } = require('./config/server.config');
const apiRouter = require('./routes');
const internalRouter = require('./routes/internal.routes');
const errorHandler = require('./utils/errorHandler');
const { IMAGES_FOLDER } = require('./utils/localImages');
const dbConnector = require('./config/db.config');


const app = express();

app.use(cors())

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

// Only for our other services
app.use('/internal', internalRouter);


app.get('/ping', (req, res) => {
    return res.json({message: 'Problem Service is alive'});
});

// last middleware if any error comes
app.use(errorHandler);

app.listen(PORT, async () => {
    console.log(`Server started at PORT: ${PORT}`);
    await dbConnector.connect();
    console.log("Successfully connected to db");
});