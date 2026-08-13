import { BaseAgent } from './base-agent';
import { coordinatorAgent, researchAgent, policyAgent, documentAgent, reviewAgent, executionAgent, assistantAgent } from './index';

export const agentRegistry: Record<string, BaseAgent> = {
  coordinator: coordinatorAgent,
  research: researchAgent,
  policy: policyAgent,
  document: documentAgent,
  review: reviewAgent,
  execution: executionAgent,
  assistant: assistantAgent
};

export const getAgent = (id: string): BaseAgent => {
  const agent = agentRegistry[id];
  if (!agent) {
    throw new Error(`Agent with id \${id} not found.`);
  }
  return agent;
};
