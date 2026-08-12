export interface AuditEvent {
  id?: string;
  workflow_id?: string;
  task_id?: string;
  user_id?: string;
  agent_name?: string;
  action: string;
  tool_used?: string;
  resource?: string;
  input_summary?: string;
  output_summary?: string;
  permission_decision?: string;
  approval_status?: string;
  timestamp?: string;
}
