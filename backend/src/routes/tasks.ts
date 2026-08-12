import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { workflowEngine, workflowEvents } from '../workflow/engine';

const router = Router();

// Buffer recent events per workflow so SSE clients that connect slightly late still get them
const eventBuffers = new Map<string, any[]>();
const MAX_BUFFER_SIZE = 100;

function bufferEvent(event: any) {
  const wfId = event.workflowId;
  if (!wfId) return;
  if (!eventBuffers.has(wfId)) {
    eventBuffers.set(wfId, []);
  }
  const buffer = eventBuffers.get(wfId)!;
  buffer.push(event);
  if (buffer.length > MAX_BUFFER_SIZE) {
    buffer.shift();
  }
}

// Listen to all workflow events and buffer them
workflowEvents.on('event', bufferEvent);

router.get('/', (_req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
  res.json(tasks);
});

router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;
    const taskDescription = description || title || '';
    const taskTitle = title || taskDescription.substring(0, 100);
    const taskId = uuidv4();

    db.prepare(`
      INSERT INTO tasks (id, user_id, title, description, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(taskId, 'user-1', taskTitle, taskDescription, 'pending');

    // Start workflow — runs asynchronously, events will be buffered
    const workflowId = await workflowEngine.startWorkflow(taskId, 'user-1', taskDescription);

    res.json({
      task: { id: taskId, title: taskTitle, status: 'pending', workflow_id: workflowId },
      workflowId
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.get('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as any;
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const workflow = task.workflow_id
    ? db.prepare('SELECT * FROM workflows WHERE id = ?').get(task.workflow_id)
    : db.prepare('SELECT * FROM workflows WHERE task_id = ?').get(task.id);

  const steps = workflow
    ? db.prepare('SELECT * FROM workflow_steps WHERE workflow_id = ? ORDER BY started_at').all((workflow as any).id)
    : [];

  const audit = workflow
    ? db.prepare('SELECT * FROM audit_events WHERE workflow_id = ? ORDER BY timestamp ASC').all((workflow as any).id)
    : [];

  res.json({ ...task, workflow, steps, audit });
});

router.get('/:id/stream', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as any;
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Find the workflow for this task
  const workflow = task.workflow_id
    ? db.prepare('SELECT * FROM workflows WHERE id = ?').get(task.workflow_id) as any
    : db.prepare('SELECT * FROM workflows WHERE task_id = ?').get(task.id) as any;

  if (!workflow) {
    return res.status(404).json({ error: 'Workflow not found' });
  }

  const workflowId = workflow.id;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // First, replay any buffered events for this workflow
  const buffered = eventBuffers.get(workflowId) || [];
  for (const event of buffered) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }

  // Then listen for new events
  const listener = (event: any) => {
    if (event.workflowId === workflowId) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };

  workflowEvents.on('event', listener);

  req.on('close', () => {
    workflowEvents.removeListener('event', listener);
  });
});

export default router;
