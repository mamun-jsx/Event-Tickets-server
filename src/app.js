import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import notFound from './middlewares/notFound.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL ||
  'http://localhost:3000,https://event-tickets-client-six.vercel.app'
)
  .split(',')
  .map((origin) => origin.trim());

// Global Middlewares
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

// Application Routes
app.use('/', routes);

// 404 & Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
