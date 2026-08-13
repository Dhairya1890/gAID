export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  systemPrompt: string;
  tools?: string[];
  permittedTools?: string[];
  permittedDataSources?: string[];
  permissionLevel?: string;
}

export interface AgentContext {
  workflowId: string;
  taskId: string;
  userId: string;
  previousResults: Record<string, any>;
  knowledgeContext?: string;
  originalRequest?: string;
}

export interface AgentResult {
  agentName: string;
  output: string;
  data: any;
  status: 'success' | 'error';
  toolsUsed?: string[];
  sourcesUsed?: string[];
  timeTakenMs?: number;
  reason?: string;
}
