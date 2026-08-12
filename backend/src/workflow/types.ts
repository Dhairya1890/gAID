export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
}

export interface WorkflowInstance {
  id: string;
  taskId: string;
  status: WorkflowStatus;
  plan?: any;
  currentStep: number;
}

export interface WorkflowStep {
  id: string;
  workflowId: string;
  agentId: string;
  status: string;
}

export type WorkflowStatus = 'pending' | 'running' | 'paused' | 'completed' | 'error';
