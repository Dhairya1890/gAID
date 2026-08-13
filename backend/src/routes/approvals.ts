import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { workflowEngine } from '../workflow/engine';

const router = Router();

router.get('/', async (req: any, res) => {
  const userId = req.userId || 'user-1';

  // Find user's role and department
  const users = await db`SELECT department_id, role FROM users WHERE id = ${userId}`;
  const departmentId = users[0]?.department_id;
  const isAdmin = users[0]?.role === 'Admin' || users[0]?.role === 'Senior Officer';

  // An approval is shown to the user if:
  // 1. They are an Admin/Senior Officer
  // 2. target_user_id exactly matches their user ID (Tier 1: Requester, or explicitly assigned)
  // 3. target_department_id exactly matches their department ID (Tier 2/3: Escalated to dept head)
  const approvals = isAdmin 
    ? await db`
        SELECT a.*, d.name AS target_department_name
        FROM approvals a
        LEFT JOIN departments d ON d.id = a.target_department_id
        ORDER BY a.created_at DESC
      `
    : await db`
        SELECT a.*, d.name AS target_department_name
        FROM approvals a
        LEFT JOIN departments d ON d.id = a.target_department_id
        WHERE a.target_user_id = ${userId}
           OR (a.target_department_id IS NOT NULL AND a.target_department_id = ${departmentId})
           OR (a.target_user_id IS NULL AND a.target_department_id IS NULL) -- fallback for old/unassigned
        ORDER BY a.created_at DESC
      `;
  res.json(approvals);
});

router.post('/:id', async (req, res) => {
  try {
    const { decision, reason, comments } = req.body;
    const approvalId = req.params.id;
    const decisionReason = reason || comments || '';

    const approvals = await db`SELECT * FROM approvals WHERE id = ${approvalId}`;
    const approval = approvals[0];
    if (!approval) return res.status(404).json({ error: 'Approval not found' });

    const normalizedDecision = decision === 'approved' || decision === 'approve' ? 'approved' : 'rejected';

    const userId = (req as any).userId || 'user-1';

    await db`
      UPDATE approvals
      SET status = ${normalizedDecision}, decision = ${normalizedDecision}, decision_reason = ${decisionReason}, decided_by = ${userId}, decided_at = CURRENT_TIMESTAMP
      WHERE id = ${approvalId}
    `;

    // Fetch task_id from workflow to log it correctly
    const workflows = await db`SELECT task_id FROM workflows WHERE id = ${approval.workflow_id}`;
    const taskId = workflows[0]?.task_id || null;

    // Log audit event
    await db`
      INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status, output_summary)
      VALUES (${uuidv4()}, ${approval.workflow_id}, ${taskId}, ${userId}, 'Human',
      ${normalizedDecision === 'approved' ? 'approval_granted' : 'approval_rejected'},
      ${normalizedDecision},
      ${`Decision: ${normalizedDecision}. ${decisionReason ? 'Reason: ' + decisionReason : ''}`})
    `;

    // Resume or stop workflow
    await workflowEngine.resumeWorkflow(approval.workflow_id, approvalId, normalizedDecision as any);

    res.json({ success: true, status: normalizedDecision });
  } catch (error) {
    console.error('Error processing approval:', error);
    res.status(500).json({ error: 'Failed to process approval' });
  }
});

export default router;
