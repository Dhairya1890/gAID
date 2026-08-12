import OpenAI from 'openai';
import { LLMProvider } from './types';

export class LocalProvider implements LLMProvider {
  private openai: OpenAI;
  private model: string;

  constructor() {
    this.openai = new OpenAI({
      baseURL: process.env.LOCAL_LLM_BASE_URL || 'http://localhost:11434/v1',
      apiKey: 'ollama', // Required by SDK but ignored by local providers usually
    });
    // Local providers might ignore the model name if they only serve one model at a time (like LM Studio defaults),
    // but Ollama requires it.
    this.model = process.env.LLM_MODEL || 'llama3.1';
  }

  async generateText(systemPrompt: string, userPrompt: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      });

      return response.choices[0]?.message?.content || '';
    } catch (error: any) {
      this.handleError(error);
      throw error;
    }
  }

  async generateJSON(systemPrompt: string, userPrompt: string): Promise<any> {
    const jsonSystemPrompt = systemPrompt + '\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no code fences, no explanation. Just the JSON object.';
    
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: jsonSystemPrompt },
          { role: 'user', content: userPrompt }
        ],
        // Note: Not all local providers support response_format: { type: 'json_object' }
        // For robustness with local LLMs, we omit it and rely on prompt engineering + manual parsing.
      });

      const text = response.choices[0]?.message?.content || '{}';
      
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
      const cleanJson = (jsonMatch[1] || text).trim();
      
      try {
        return JSON.parse(cleanJson);
      } catch (e) {
        console.error('Failed to parse JSON response from Local LLM:', cleanJson);
        throw new Error('Invalid JSON received from Local LLM');
      }
    } catch (error: any) {
      this.handleError(error);
      throw error;
    }
  }

  private handleError(error: any) {
    console.error('Local LLM Provider Error:', error.message);
    if (error.code === 'ECONNREFUSED' || error.message.includes('fetch failed') || error.message.includes('Connection refused')) {
      console.error(`\n[CRITICAL] Local LLM is unreachable at ${this.openai.baseURL}`);
      console.error('Ensure your local inference server (e.g., Ollama or LM Studio) is running.\n');
    }
  }
}
