import { grokConfig } from '../config/grok.js';
import { AppError } from '../utils/app-error.js';

/**
 * Calls the official xAI Grok chat completions REST API with timeout and retry support.
 * @param {{ systemPrompt: string, userPrompt: string, model?: string }} params
 * @returns {Promise<string>}
 */
export async function callGrokChatCompletion({ systemPrompt, userPrompt, model }) {
  if (!grokConfig.apiKey) {
    throw new AppError('Grok AI service is not configured (missing XAI_API_KEY).', 503);
  }

  const targetModel = model || grokConfig.model;
  let lastError;

  for (let attempt = 0; attempt <= grokConfig.maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), grokConfig.timeoutMs);

    try {
      const response = await fetch(`${grokConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${grokConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: targetModel,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        const isTransient = response.status === 429 || response.status >= 500;
        if (isTransient && attempt < grokConfig.maxRetries) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
          continue;
        }
        throw new AppError(
          `Grok API request failed (${response.status}): ${errorText || response.statusText}`,
          response.status >= 500 ? 502 : 400
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new AppError('Grok API returned an empty response.', 502);
      }

      return content;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (error.name === 'AbortError') {
        lastError = new AppError('Grok API request timed out.', 504);
      }

      if (attempt < grokConfig.maxRetries && !(error instanceof AppError && error.statusCode < 500)) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  throw lastError instanceof AppError
    ? lastError
    : new AppError(`Grok API error: ${lastError?.message || 'Unknown error'}`, 502);
}
