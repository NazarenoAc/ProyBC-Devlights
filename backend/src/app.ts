import express from 'express';
import helmet from 'helmet';

import { errorHandler, notFound } from './middlewares/error-handler.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ message: 'API de gastroOS funcionando' });
});

// Each module registers its routes here, before notFound, for example:
// app.use('/api/v1/tables', tablesRouter);

app.use(notFound);
app.use(errorHandler);
