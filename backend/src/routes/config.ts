import { Router } from 'express';
import { getConfig, updateConfig } from '../utils/config';
import http from 'http';

const router = Router();

router.get('/', (req, res) => {
  res.json(getConfig());
});

router.post('/', (req, res) => {
  const newConfig = updateConfig(req.body);
  res.json(newConfig);
});

router.get('/ollama/models', (req, res) => {
  const config = getConfig();
  
  // Use URL to correctly parse baseUrl (handling http/https and paths)
  const baseUrl = config.ollamaBaseUrl.replace(/\/$/, '');
  const url = `${baseUrl}/api/tags`;

  const reqObj = (url.startsWith('https') ? require('https') : require('http')).get(url, (response: any) => {
    let data = '';

    response.on('data', (chunk: any) => {
      data += chunk;
    });

    response.on('end', () => {
      if (response.statusCode && response.statusCode >= 400) {
        return res.json({ error: 'http_error', statusCode: response.statusCode, models: [] });
      }
      try {
        const parsed = JSON.parse(data);
        res.json(parsed); // returns { models: [...] }
      } catch (e) {
        res.status(500).json({ error: 'parse_error', message: 'Failed to parse Ollama response', models: [] });
      }
    });
  }).on('error', (err: any) => {
    // If connection refused, Ollama is likely not running
    res.json({ error: 'connection_failed', message: err.message, models: null });
  });
  
  reqObj.setTimeout(3000, () => {
      reqObj.destroy();
      res.json({ error: 'timeout', message: 'Connection to Ollama timed out', models: null });
  });
});

export default router;
