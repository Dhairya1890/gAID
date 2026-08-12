import { Tool } from '../types';
import { v4 as uuidv4 } from 'uuid';
import db from '../../db/database';

export const RequestApprovalTool: Tool = {
  name: 'request_approval',
  description: 'Request human approval before taking a sensitive or high-risk action. Use this when submitting official documents, making financial decisions, or performing irreversible actions.',
  inputSchema: {
    type: 'object',
    properties: {
      reason: { type: 'string', description: 'Why approval is needed' },
      action_description: { type: 'string', description: 'What action needs to be approved' },
      proposed_changes: { type: 'string', description: 'The content or changes to be reviewed' }
    },
    required: ['reason', 'action_description']
  },
  outputSchema: { type: 'object' },
  riskLevel: 'HIGH',
  async execute(input: any, context: any) {
    // Create a real pending approval record in the database
    const approvalId = uuidv4();
    const stepId = context.currentStepId || uuidv4();

    try {
      await db`
        INSERT INTO approvals (id, workflow_id, step_id, status, action_description, reason, proposed_changes, agent_id)
        VALUES (
          ${approvalId},
          ${context.workflowId || null},
          ${stepId},
          'pending',
          ${input.action_description || 'Action requires approval'},
          ${input.reason},
          ${input.proposed_changes || null},
          ${context.agentName || 'agent'}
        )
      `;

      // Log audit event
      await db`
        INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status, output_summary)
        VALUES (
          ${uuidv4()},
          ${context.workflowId || null},
          ${context.taskId || null},
          ${context.userId || null},
          ${context.agentName || 'agent'},
          'approval_requested',
          'pending',
          ${input.reason}
        )
      `;

      return {
        approvalId,
        status: 'pending_approval',
        message: 'Approval request created. Waiting for human decision.',
        reason: input.reason
      };
    } catch (err: any) {
      console.error('Failed to create approval record:', err);
      return { status: 'pending_approval', reason: input.reason, error: err.message };
    }
  }
};
