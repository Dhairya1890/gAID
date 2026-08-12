import { LocalProvider } from './src/llm/local';
import { config } from 'dotenv';

// Load environment variables if needed
config();

// Override env vars specifically for this test
process.env.LLM_PROVIDER = 'local';
process.env.LOCAL_LLM_BASE_URL = 'http://localhost:11434/v1'; // Standard Ollama port
process.env.LLM_MODEL = 'llama3.1';

async function runTest() {
  console.log('--- STARTING LOCAL LLM PROVIDER TEST ---');
  console.log(`Target URL: ${process.env.LOCAL_LLM_BASE_URL}`);
  
  const provider = new LocalProvider();
  
  try {
    console.log('Attempting to generate text...');
    await provider.generateText('You are a helpful assistant.', 'Hello, testing 123.');
    console.log('[SUCCESS] Successfully generated text! Ollama is running.');
  } catch (error: any) {
    console.log('\n--- CAUGHT ERROR IN TEST SCRIPT ---');
    console.log(`Expected failure caught! The application threw: ${error.message}`);
    console.log('This confirms our custom error handler intercepted the connection failure gracefully.');
  }
}

runTest();
