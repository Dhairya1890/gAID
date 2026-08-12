# GovFlow AI — Local AI Setup

GovFlow AI supports running completely offline using a local AI inference engine. This ensures that sensitive government data never leaves your infrastructure.

We support OpenAI-compatible endpoints, which means you can use popular tools like **Ollama** or **LM Studio**.

## 1. Install an Inference Engine

### Option A: Ollama (Recommended)
1. Download and install Ollama from [ollama.com](https://ollama.com/).
2. Start the Ollama application.
3. Open a terminal and pull a model. For example:
   ```bash
   ollama run llama3.1
   ```
   *Note: Ollama exposes its API at `http://localhost:11434/v1` by default.*

### Option B: LM Studio
1. Download and install LM Studio from [lmstudio.ai](https://lmstudio.ai/).
2. Search for and download a model (e.g., Llama-3-8B-Instruct GGUF).
3. Go to the "Local Server" tab and start the server.
   *Note: LM Studio usually exposes its API at `http://localhost:1234/v1` by default.*

## 2. Configure GovFlow AI

Create or edit your `.env` file in the root of the project to tell the backend to use the local provider.

```env
# Tell the system to use the local provider
LLM_PROVIDER=local

# Set the base URL of your inference engine
# For Ollama: http://localhost:11434/v1
# For LM Studio: http://localhost:1234/v1
LOCAL_LLM_BASE_URL=http://localhost:11434/v1

# Specify the model name you downloaded
LLM_MODEL=llama3.1
```

## 3. Run the Application

Start the GovFlow AI stack as usual:
```bash
npm run dev
```

The agents will now transparently route their requests to your local model!

## Troubleshooting

- **Error: Local LLM is unreachable / Connection refused**
  Ensure your inference engine (Ollama/LM Studio) is currently running and accessible at the `LOCAL_LLM_BASE_URL` you specified in your `.env`.
- **Error: Model not found**
  Ensure the `LLM_MODEL` exactly matches the tag of the model you downloaded (e.g., `llama3.1` or `qwen2.5`).
