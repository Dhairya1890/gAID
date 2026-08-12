import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { workflowEngine } from '../workflow/engine';

const router = Router();

router.get('/', async (_req, res) => {
  const approvals = await db`SELECT * FROM approvals ORDER BY created_at DESC`;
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

    await db`
      UPDATE approvals
      SET status = ${normalizedDecision}, decision = ${normalizedDecision}, decision_reason = ${decisionReason}, decided_by = 'user-1', decided_at = CURRENT_TIMESTAMP
      WHERE id = ${approvalId}
    `;

    // Log audit event
    await db`
      INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status, output_summary)
      VALUES (${uuidv4()}, ${approval.workflow_id}, null, 'user-1', 'Human',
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
