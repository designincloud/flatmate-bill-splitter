/**
 * Shared server-side AI helper for Vercel Serverless Functions & local Node server.
 * Supports GEMINI_API_KEY or OPENAI_API_KEY via environment variables.
 * Never simulates AI responses when keys are missing.
 */

function getAIConfig() {
  const gatewayKey = process.env.AI_GATEWAY_API_KEY || '';
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  const openaiKey = process.env.OPENAI_API_KEY || '';
  if (gatewayKey) return { configured: true, provider: 'vercel-ai-gateway', apiKey: gatewayKey };
  if (geminiKey) return { configured: true, provider: 'gemini', apiKey: geminiKey };
  if (openaiKey) return { configured: true, provider: 'openai', apiKey: openaiKey };
  return { configured: false, provider: null, apiKey: '' };
}

async function callAIText({ systemPrompt, userPrompt, imageDataUrl, jsonMode = false }) {
  const cfg = getAIConfig();
  if (!cfg.configured) {
    const err = new Error(
      'AI capability requires configuration. Set GEMINI_API_KEY or OPENAI_API_KEY on the server to enable AI features.'
    );
    err.statusCode = 503;
    err.notConfigured = true;
    throw err;
  }

  if (cfg.provider === 'gemini') {
    const parts = [{ text: `${systemPrompt}\n\n${userPrompt}` }];
    if (imageDataUrl) {
      const m = String(imageDataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!m) {
        const err = new Error('Invalid image data URL.');
        err.statusCode = 400;
        throw err;
      }
      parts.push({
        inline_data: {
          mime_type: m[1],
          data: m[2],
        },
      });
    }

    const candidates = [
      process.env.GEMINI_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-3.8-flash',
      'gemini-helium',
      'gemini-2.5-flash',
    ].filter(Boolean);

    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: jsonMode ? { responseMimeType: 'application/json' } : {},
    };

    let lastErr = null;
    for (const model of candidates) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      let res;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(12000),
        });
      } catch (fetchErr) {
        lastErr = new Error(`Gemini request timed out or failed for ${model}: ${fetchErr.message}`);
        continue;
      }

      if (res.status === 404 || res.status === 429 || res.status === 503) {
        const text = await res.text().catch(() => '');
        lastErr = new Error(`Gemini model ${model} unavailable (${res.status}): ${text.slice(0, 140)}`);
        continue;
      }

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const err = new Error(`Gemini API error (${res.status}): ${text.slice(0, 160)}`);
        err.statusCode = 502;
        throw err;
      }

      const data = await res.json();
      const out = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!out) {
        const err = new Error('Empty response from Gemini API.');
        err.statusCode = 502;
        throw err;
      }
      return out;
    }

    const err = lastErr || new Error('No compatible Gemini model found for this API key.');
    err.statusCode = 502;
    throw err;
  }

  // Vercel AI Gateway or OpenAI
  const isGateway = cfg.provider === 'vercel-ai-gateway';
  const endpoint = isGateway
    ? 'https://ai-gateway.vercel.sh/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';
  const model = isGateway ? 'google/gemini-2.5-flash' : 'gpt-4o-mini';

  const userContent = imageDataUrl
    ? [
        { type: 'text', text: userPrompt },
        { type: 'image_url', image_url: { url: imageDataUrl } },
      ]
    : userPrompt;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`${isGateway ? 'Vercel AI Gateway' : 'OpenAI'} error (${res.status}): ${text.slice(0, 160)}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await res.json();
  const out = data?.choices?.[0]?.message?.content || '';
  if (!out) {
    const err = new Error('Empty response from OpenAI API.');
    err.statusCode = 502;
    throw err;
  }
  return out;
}

module.exports = { getAIConfig, callAIText };
