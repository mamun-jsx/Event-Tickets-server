import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import notFound from './middlewares/notFound.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// Global Middlewares
app.use(cors());
app.use(express.json());

// Application Routes
app.use('/', routes);

// 404 & Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
