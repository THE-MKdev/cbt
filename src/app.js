const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./utils/logger');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const healthRouter = require('./routes/health.routes');
const quizRouter = require('./routes/quiz.routes');
const authRouter = require('./routes/auth.routes');
const attemptRouter = require('./routes/attempt.routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// --- Security & parsing ---
app.use(helmet());
app.use(cors());
app.use(express.json());

// --- Structured request logging ---
app.use(pinoHttp({ logger }));

// --- Swagger docs ---
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// --- Routes ---
app.use('/health', healthRouter);
app.use('/auth', authRouter);
app.use('/quizzes', quizRouter);
app.use('/attempts', attemptRouter);

// --- 404 handler ---
app.all('/', (req, res) => {
  res.status(404).json({ status: 'fail', message: `Can't find ${req.originalUrl} on this server` });
});

// --- Global error handler ---
app.use(errorHandler);

module.exports = app;