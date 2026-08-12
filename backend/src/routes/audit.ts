import { Router } from 'express';
import db from '../db/database';

const router = Router();

router.get('/', (req, res) => {
  const events = db.prepare('SELECT * FROM audit_events ORDER BY timestamp DESC').all();
  res.json(events);
});

router.get('/workflow/:workflowId', (req, res) => {
  const events = db.prepare('SELECT * FROM audit_events WHERE workflow_id = ? ORDER BY timestamp ASC').all(req.params.workflowId);
  res.json(events);
});

export default router;
