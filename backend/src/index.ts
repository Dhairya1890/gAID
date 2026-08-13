import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db/database';
import { authenticateToken, requireAdmin } from './routes/auth';

import authRouter from './routes/auth';
import tasksRouter from './routes/tasks';
import approvalsRouter from './routes/approvals';
import documentsRouter from './routes/documents';
import auditRouter from './routes/audit';
import configRouter from './routes/config';
import chatRouter from './routes/chat';
import departmentsRouter from './routes/departments';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Initialize Database
initDb().catch(err => {
  console.error("Database initialization failed:", err);
  process.exit(1);
});

// Middleware
app.use(cors({
  origin: '*',
  credentials: false
}));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRouter);

// Apply auth to all subsequent routes
app.use('/api', authenticateToken);

app.use('/api/tasks', tasksRouter);
app.use('/api/approvals', approvalsRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/chat', chatRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/config', configRouter);

// Apply requireAdmin to admin-only routes
app.use('/api/audit', requireAdmin, auditRouter);

// Error handling
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err.stack || err.message);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(port, () => {
  console.log('=================================');
  console.log('  Cognis AI Backend');
  console.log('  Port: ' + port);
  console.log('  Status: Running');
  console.log('=================================');
});
