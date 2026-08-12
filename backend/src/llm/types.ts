export interface LLMProvider {
  generateText(systemPrompt: string, userPrompt: string): Promise<string>;
  generateJSON(systemPrompt: string, userPrompt: string): Promise<any>;
}
