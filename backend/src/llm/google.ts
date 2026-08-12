import { GoogleGenerativeAI } from '@google/generative-ai';
import { LLMProvider } from './types';

export class GoogleProvider implements LLMProvider {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  }

  async generateText(systemPrompt: string, userPrompt: string): Promise<string> {
    const result = await this.model.generateContent({
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
    });
    return result.response.text();
  }

  async generateJSON(systemPrompt: string, userPrompt: string): Promise<any> {
    const jsonSystemPrompt = systemPrompt + '\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no code fences, no explanation. Just the JSON object.';
    const text = await this.generateText(jsonSystemPrompt, userPrompt);
    // Extract JSON from the response even if it has markdown fences
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const cleanJson = (jsonMatch[1] || text).trim();
    return JSON.parse(cleanJson);
  }
}
