import { AgentConfig, AgentContext, AgentResult } from './types';
import { getLangchainTools } from '../tools/langchain-tools';
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOllama } from "@langchain/ollama";
import { getConfig } from "../utils/config";

export function getModel() {
  const config = getConfig();
  const provider = config.llmProvider;
  
  if (provider === 'google' && process.env.GOOGLE_API_KEY) {
    return new ChatGoogleGenerativeAI({
      model: 'gemini-3.5-flash',
      temperature: 0,
    });
  } else if (provider === 'ollama') {
    return new ChatOllama({
      baseUrl: config.ollamaBaseUrl,
      model: config.ollamaModel,
      temperature: 0,
    });
  }
  
  throw new Error(`Unsupported or unconfigured LLM_PROVIDER: ${provider}`);
}

export class BaseAgent {
  constructor(public config: AgentConfig) {}

  async execute(context: AgentContext, task: string): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      let tools = getLangchainTools(context);
      if (this.config.tools) {
        tools = tools.filter(t => this.config.tools?.includes(t.name));
      }
      const model = getModel();

      let userPrompt = `Task: ${task}\n\nOriginal Request: ${context.originalRequest || 'N/A'}`;
      if (context.knowledgeContext) {
        userPrompt += `\n\nKnowledge Context:\n${context.knowledgeContext}`;
      }
      if (Object.keys(context.previousResults).length > 0) {
        userPrompt += `\n\nPrevious Results:\n${JSON.stringify(context.previousResults, null, 2)}`;
      }

      const systemPrompt = this.config.systemPrompt + "\n\nIMPORTANT: You have access to tools. If you need information, use the tools. When you are finished, your final message MUST be exactly the required JSON format and nothing else. Do not use markdown blocks for the final JSON.";

      const inputs = {
        messages: [
          new SystemMessage(systemPrompt),
          new HumanMessage(userPrompt),
        ],
      };

      let finalMessageContent;
      let toolsUsed: string[] = [];

      if (tools.length > 0) {
        const agent = createReactAgent({
          llm: model,
          tools,
        });
        const result = await agent.invoke(inputs);
        finalMessageContent = result.messages[result.messages.length - 1].content;
        toolsUsed = result.messages
          .filter((m: any) => m._getType() === 'tool')
          .map((m: any) => m.name);
      } else {
        const result = await model.invoke(inputs.messages);
        finalMessageContent = result.content;
      }

      const finalMessage = typeof finalMessageContent === 'string' ? finalMessageContent : JSON.stringify(finalMessageContent);
      
      let parsedData = {};
      try {
        const jsonMatch = finalMessage.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, finalMessage];
        const cleanJson = (jsonMatch[1] || finalMessage).trim();
        parsedData = JSON.parse(cleanJson);
      } catch (e) {
        console.warn('Failed to parse agent final output as JSON, wrapping in object.', e);
        parsedData = { summary: finalMessage };
      }

      // toolsUsed is already extracted above

      return {
        agentName: this.config.name,
        output: finalMessage,
        data: parsedData,
        status: 'success',
        toolsUsed: [...new Set(toolsUsed)] as string[],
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
  async stream(context: AgentContext, task: string, onChunk: (chunk: string) => void): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      let tools = getLangchainTools(context);
      if (this.config.tools) {
        tools = tools.filter(t => this.config.tools?.includes(t.name));
      }
      const model = getModel();

      let userPrompt = `Task: ${task}\n\nOriginal Request: ${context.originalRequest || 'N/A'}`;
      if (context.knowledgeContext) {
        userPrompt += `\n\nKnowledge Context:\n${context.knowledgeContext}`;
      }
      if (Object.keys(context.previousResults).length > 0) {
        userPrompt += `\n\nPrevious Results:\n${JSON.stringify(context.previousResults, null, 2)}`;
      }

      const systemPrompt = this.config.systemPrompt + "\n\nIMPORTANT: You are interacting directly with the user. Answer naturally. Do NOT output raw JSON unless specifically asked.";

      const inputs = {
        messages: [
          new SystemMessage(systemPrompt),
          new HumanMessage(userPrompt),
        ],
      };

      let fullText = '';
      let toolsUsed: string[] = [];

      if (tools.length > 0) {
        const agent = createReactAgent({
          llm: model,
          tools,
        });
        const stream = await agent.streamEvents(inputs, { version: "v2" });
        for await (const event of stream) {
          if (event.event === "on_chat_model_stream") {
            const chunk = event.data?.chunk?.content || "";
            if (chunk) {
              fullText += chunk;
              onChunk(chunk);
            }
          } else if (event.event === "on_tool_start") {
            toolsUsed.push(event.name);
          }
        }
      } else {
        const stream = await model.stream(inputs.messages);
        for await (const chunk of stream) {
          const content = chunk.content || "";
          if (content) {
            fullText += content;
            onChunk(content as string);
          }
        }
      }

      return {
        agentName: this.config.name,
        output: fullText,
        data: { summary: fullText },
        status: 'success',
        toolsUsed: [...new Set(toolsUsed)] as string[],
        sourcesUsed: context.knowledgeContext ? ['knowledge_base'] : [],
        timeTakenMs: Date.now() - startTime
      };
    } catch (error) {
      console.error(`Error streaming in ${this.config.name}:`, error);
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
