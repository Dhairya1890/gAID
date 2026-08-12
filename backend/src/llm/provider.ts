import { LLMProvider } from './types';
import { MockProvider } from './mock';
import { GoogleProvider } from './google';
import { OpenAIProvider } from './openai';
import { LocalProvider } from './local';

let providerInstance: LLMProvider | null = null;

export const getProvider = (): LLMProvider => {
  if (providerInstance) return providerInstance;
  
  const provider = process.env.LLM_PROVIDER || 'mock';
  
  switch (provider) {
    case 'google':
      if (!process.env.GOOGLE_API_KEY) {
        console.warn('GOOGLE_API_KEY not set, falling back to mock provider');
        providerInstance = new MockProvider();
      } else {
        providerInstance = new GoogleProvider();
      }
      break;
    case 'openai':
      if (!process.env.OPENAI_API_KEY) {
        console.warn('OPENAI_API_KEY not set, falling back to mock provider');
        providerInstance = new MockProvider();
      } else {
        providerInstance = new OpenAIProvider();
      }
      break;
    case 'local':
      providerInstance = new LocalProvider();
      break;
    default:
      providerInstance = new MockProvider();
  }
  
  return providerInstance;
};
