import dotenv from 'dotenv';
dotenv.config();

export interface AppConfig {
  llmProvider: 'google' | 'ollama' | 'anthropic' | 'openai';
  ollamaModel: string;
  ollamaBaseUrl: string;
  approvalThreshold: string;
}

let config: AppConfig = {
  llmProvider: (process.env.LLM_PROVIDER as any) || 'google',
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  approvalThreshold: process.env.APPROVAL_THRESHOLD || 'HIGH_AND_MEDIUM'
};

import fs from 'fs';
import path from 'path';

export function getConfig(): AppConfig {
  return config;
}

export function updateConfig(newConfig: Partial<AppConfig>): AppConfig {
  config = { ...config, ...newConfig };
  
  // Persist to .env file
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, 'utf8');
      
      const updateEnvVar = (key: string, value: string) => {
        const regex = new RegExp(`^#?\\s*${key}=.*$`, 'm');
        if (regex.test(envContent)) {
          envContent = envContent.replace(regex, `${key}=${value}`);
        } else {
          envContent += `\n${key}=${value}`;
        }
      };

      updateEnvVar('LLM_PROVIDER', config.llmProvider);
      updateEnvVar('OLLAMA_MODEL', config.ollamaModel);
      updateEnvVar('OLLAMA_BASE_URL', config.ollamaBaseUrl);
      updateEnvVar('APPROVAL_THRESHOLD', config.approvalThreshold);

      fs.writeFileSync(envPath, envContent);
    }
  } catch (error) {
    console.error('Failed to persist config to .env', error);
  }

  return config;
}
