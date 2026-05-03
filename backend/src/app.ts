import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.routes';
import transactionRoutes from './routes/transactions.routes';
import categoryRoutes from './routes/categories.routes';
import reportRoutes from './routes/reports.routes';
import budgetRoutes from './routes/budgets.routes';
import accountRoutes from './routes/accounts.routes';
import investmentRoutes from './routes/investments.routes';
import networthRoutes from './routes/networth.routes';

import { errorMiddleware, notFoundMiddleware } from './middleware/error.middleware';

const app = express();
const PORT = process.env.PORT || 3000;

// ── CORS
app.use(
  cors({
    origin: '*', // Allow all during debug
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ── Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logger
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ── Health Check
app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'Money Tracker API running', timestamp: new Date().toISOString() });
});

// ── Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/investments', investmentRoutes);
app.use('/api/networth', networthRoutes);

// ── 404 + Error Handlers
app.use(notFoundMiddleware);
app.use(errorMiddleware);

// ── Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 Money Tracker API running at http://localhost:${PORT}`);
  console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}\n`);
});

export default app;
