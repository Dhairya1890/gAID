import OpenAI from 'openai';
import { LLMProvider } from './types';

export class OpenAIProvider implements LLMProvider {
  private openai: OpenAI;
  private model: string;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
    this.model = process.env.LLM_MODEL || 'gpt-4o-mini';
  }

  async generateText(systemPrompt: string, userPrompt: string): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
    });

    return response.choices[0]?.message?.content || '';
  }

  async generateJSON(systemPrompt: string, userPrompt: string): Promise<any> {
    const jsonSystemPrompt = systemPrompt + '\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no code fences, no explanation. Just the JSON object.';
    
    const response = await this.openai.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: jsonSystemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' }
    });

    const text = response.choices[0]?.message?.content || '{}';
    // Fallback extraction in case it still uses markdown fences
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const cleanJson = (jsonMatch[1] || text).trim();
    
    try {
      return JSON.parse(cleanJson);
    } catch (e) {
      console.error('Failed to parse JSON response from OpenAI:', cleanJson);
      throw new Error('Invalid JSON received from OpenAI');
    }
  }
}
