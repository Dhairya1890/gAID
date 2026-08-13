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
      proposed_changes: { type: 'string', description: 'The content or changes to be reviewed' },
      escalation_level: { type: 'string', description: 'Optional: "REQUESTER" (default) or "DEPARTMENT_HEAD"' },
      target_department_id: { type: 'string', description: 'Optional: Route to a different department head (e.g. dept-finance)' }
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
      let targetUserId = context.userId || null;
      let targetDeptId = context.departmentId || null;

      // Handle Escalation to Department Head
      if (input.escalation_level === 'DEPARTMENT_HEAD' || input.target_department_id) {
        if (input.target_department_id) {
          targetDeptId = input.target_department_id;
        }
        if (targetDeptId) {
          const depts = await db`SELECT head_user_id FROM departments WHERE id = ${targetDeptId}`;
          if (depts[0]?.head_user_id) {
            targetUserId = depts[0].head_user_id;
          }
        }
      }

      await db`
        INSERT INTO approvals (id, workflow_id, step_id, status, action_description, reason, proposed_changes, agent_id, target_user_id, target_department_id)
        VALUES (
          ${approvalId},
          ${context.workflowId || null},
          ${stepId},
          'pending',
          ${input.action_description || 'Action requires approval'},
          ${input.reason},
          ${input.proposed_changes || null},
          ${context.agentName || 'agent'},
          ${targetUserId},
          ${targetDeptId}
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
