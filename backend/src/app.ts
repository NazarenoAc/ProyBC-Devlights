import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';

import { errorHandler, notFound } from './middlewares/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { establishmentRouter } from './modules/establishments/establishments.routes.js';
import { publicRouter } from './modules/public/public.routes.js';
import { tablesRouter } from './modules/tables/tables.routes.js';
import { usersRouter } from './modules/users/users.routes.js';

export const app = express();

app.disable('x-powered-by');
// Only the Next.js proxy on this same machine is trusted to say the real client IP.
app.set('trust proxy', 'loopback');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/', (_req, res) => {
  res.json({ message: 'API de gastroOS funcionando' });
});

// Each module registers its routes here, before notFound.
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/establishment', establishmentRouter);
app.use('/api/v1/tables', tablesRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/public', publicRouter);

app.use(notFound);
app.use(errorHandler);
