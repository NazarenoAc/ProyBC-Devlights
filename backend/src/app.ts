import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';

import { errorHandler, notFound } from './middlewares/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { establishmentRouter } from './modules/establishments/establishments.routes.js';
import { publicRouter } from './modules/public/public.routes.js';
import { serviceRequestsPublicRouter, serviceRequestsRouter } from './modules/service-requests/service-requests.routes.js';
import {
  tableSessionsByTableRouter,
  tableSessionsPublicRouter,
  tableSessionsRouter,
} from './modules/table-sessions/table-sessions.routes.js';
import { tablesRouter } from './modules/tables/tables.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { productsRouter } from './modules/products/products.routes.js';
import { billsPublicRouter, billsRouter } from './modules/bills/bills.routes.js';
import { consumptionsRouter } from './modules/consumptions/consumptions.routes.js';

export const app = express();

app.disable('x-powered-by');
// The X-Forwarded-For header is not trusted: the Next.js proxy passes on whatever the client sends,
// so anyone could fake their IP. Without trust proxy, req.ip is the address that really connected.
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
// Session routes go first: the tables router asks for login on every request that reaches it.
app.use('/api/v1/tables', tableSessionsByTableRouter);
app.use('/api/v1/tables', tablesRouter);
app.use('/api/v1/table-sessions', tableSessionsRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/public', publicRouter);
app.use('/api/v1/public', tableSessionsPublicRouter);
app.use('/api/v1/public', serviceRequestsPublicRouter);
app.use('/api/v1/service-requests', serviceRequestsRouter);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/products', productsRouter);
app.use('/api/v1/table-sessions', consumptionsRouter);
app.use('/api/v1/table-sessions', billsRouter);
app.use('/api/v1/public', billsPublicRouter);

app.use(notFound);
app.use(errorHandler);
