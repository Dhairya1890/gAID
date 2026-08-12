import { AgentConfig, AgentContext, AgentResult } from './types';
import { getProvider } from '../llm/provider';

export class BaseAgent {
  constructor(public config: AgentConfig) {}

  async execute(context: AgentContext, task: string): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      const llm = getProvider();
      
      let userPrompt = `Task: ${task}\n\nOriginal Request: ${context.originalRequest || 'N/A'}`;
      
      if (context.knowledgeContext) {
        userPrompt += `\n\nKnowledge Context:\n${context.knowledgeContext}`;
      }

      if (Object.keys(context.previousResults).length > 0) {
        userPrompt += `\n\nPrevious Results:\n${JSON.stringify(context.previousResults, null, 2)}`;
      }

      const responseData = await llm.generateJSON(this.config.systemPrompt, userPrompt);
      
      return {
        agentName: this.config.name,
        output: JSON.stringify(responseData),
        data: responseData,
        status: 'success',
        toolsUsed: [],
        sourcesUsed: context.knowledgeContext ? ['knowledge_base'] : [],
        timeTakenMs: Date.now() - startTime
      };
    } catch (error) {
      console.error(`Error in ${this.config.name}:`, error);
      return {
        agentName: this.config.name,
        output: error instanceof Error ? error.message : 'Unknown error',
        data: {},
        status: 'error',
        timeTakenMs: Date.now() - startTime,
        reason: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}
