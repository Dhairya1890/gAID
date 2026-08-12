import db from '../db/database';
import { v4 as uuidv4 } from 'uuid';
import { AuditEvent } from './types';

export class AuditLogger {
  static log(event: AuditEvent) {
    const id = event.id || uuidv4();
    db`
      INSERT INTO audit_events (
        id, workflow_id, task_id, user_id, agent_name, action,
        tool_used, resource, input_summary, output_summary,
        permission_decision, approval_status
      ) VALUES (
        ${id},
        ${event.workflow_id || null},
        ${event.task_id || null},
        ${event.user_id || null},
        ${event.agent_name || null},
        ${event.action},
        ${event.tool_used || null},
        ${event.resource || null},
        ${event.input_summary || null},
        ${event.output_summary || null},
        ${event.permission_decision || null},
        ${event.approval_status || null}
      )
    `.catch(e => console.error("Logger error:", e));
  }
}
