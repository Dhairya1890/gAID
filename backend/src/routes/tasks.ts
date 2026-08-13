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

router.get('/', async (req: any, res) => {
  const userId = req.userId || 'user-1';

  // Fetch the requesting user's department
  const users = await db`SELECT department_id, role FROM users WHERE id = ${userId}`;
  const user = users[0];

  const isAdmin = user?.role === 'Admin' || user?.role === 'Senior Officer';

  // Admins see all tasks; regular users see only their department's tasks
  const tasks = isAdmin
    ? await db`
        SELECT t.*, d.name AS department_name
        FROM tasks t
        LEFT JOIN departments d ON d.id = t.department_id
        ORDER BY t.created_at DESC
      `
    : await db`
        SELECT t.*, d.name AS department_name
        FROM tasks t
        LEFT JOIN departments d ON d.id = t.department_id
        WHERE t.user_id = ${userId}
        ORDER BY t.created_at DESC
      `;

  res.json(tasks);
});

router.post('/', async (req: any, res) => {
  try {
    const { title, description } = req.body;
    const taskDescription = description || title || '';
    const taskTitle = title || taskDescription.substring(0, 100);
    const taskId = uuidv4();
    const userId = req.userId || 'user-1';

    // Look up submitting user's department
    const users = await db`SELECT department_id FROM users WHERE id = ${userId}`;
    const departmentId = users[0]?.department_id || null;

    await db`
      INSERT INTO tasks (id, user_id, title, description, status, department_id)
      VALUES (${taskId}, ${userId}, ${taskTitle}, ${taskDescription}, 'pending', ${departmentId})
    `;

    // Start workflow — passes department context for scoped KB search
    const workflowId = await workflowEngine.startWorkflow(taskId, userId, taskDescription, departmentId);

    res.json({
      task: { id: taskId, title: taskTitle, status: 'pending', workflow_id: workflowId, department_id: departmentId },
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
