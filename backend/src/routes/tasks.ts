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

router.get('/', async (_req, res) => {
  const tasks = await db`SELECT * FROM tasks ORDER BY created_at DESC`;
  res.json(tasks);
});

router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;
    const taskDescription = description || title || '';
    const taskTitle = title || taskDescription.substring(0, 100);
    const taskId = uuidv4();

    await db`
      INSERT INTO tasks (id, user_id, title, description, status)
      VALUES (${taskId}, 'user-1', ${taskTitle}, ${taskDescription}, 'pending')
    `;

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

router.get('/:id', async (req, res) => {
  const tasks = await db`SELECT * FROM tasks WHERE id = ${req.params.id}`;
  const task = tasks[0];
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const workflows = task.workflow_id
    ? await db`SELECT * FROM workflows WHERE id = ${task.workflow_id}`
    : await db`SELECT * FROM workflows WHERE task_id = ${task.id}`;
  const workflow = workflows[0];

  const steps = workflow
    ? await db`SELECT * FROM workflow_steps WHERE workflow_id = ${workflow.id} ORDER BY started_at`
    : [];

  const audit = workflow
    ? await db`SELECT * FROM audit_events WHERE workflow_id = ${workflow.id} ORDER BY timestamp ASC`
    : [];

  res.json({ ...task, workflow, steps, audit });
});

router.get('/:id/stream', async (req, res) => {
  const tasks = await db`SELECT * FROM tasks WHERE id = ${req.params.id}`;
  const task = tasks[0];
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Find the workflow for this task
  const workflows = task.workflow_id
    ? await db`SELECT * FROM workflows WHERE id = ${task.workflow_id}`
    : await db`SELECT * FROM workflows WHERE task_id = ${task.id}`;
  const workflow = workflows[0];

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
