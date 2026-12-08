const express = require('express');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Order matters: logger -> cors -> body parser -> routers -> 404 -> error handler
app.use(requestLogger);
// exposedHeaders lets browser code read X-Cache (Postman sees it either way)
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(','), exposedHeaders: ['X-Cache'] }));
app.use(express.json());

app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use('/api/v1/hubs', require('./routes/hub.routes'));
app.use('/api/v1/parcels', require('./routes/parcel.routes'));
app.use('/api/v1/cities', require('./routes/city.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
