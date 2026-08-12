import { Router } from 'express';
import db from '../db/database';

const router = Router();

router.get('/', async (req, res) => {
  const events = await db`SELECT * FROM audit_events ORDER BY timestamp DESC`;
  res.json(events);
});

router.get('/workflow/:workflowId', async (req, res) => {
  const events = await db`SELECT * FROM audit_events WHERE workflow_id = ${req.params.workflowId} ORDER BY timestamp ASC`;
  res.json(events);
});

export default router;
