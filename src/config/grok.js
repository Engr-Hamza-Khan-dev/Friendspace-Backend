import env from './env.js';

export const grokConfig = {
  apiKey: env.XAI_API_KEY,
  model: env.XAI_MODEL || 'openai/gpt-oss-120b',
  baseUrl: 'https://api.groq.com/openai/v1',
  timeoutMs: 30000,
  maxRetries: 2,
  maxMessagesPerChunk: 80,
  maxTotalMessages: 250,
};
