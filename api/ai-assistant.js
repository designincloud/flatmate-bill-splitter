const { callAIText } = require('./_ai-helper');

const ASSISTANT_PROMPT = `You are the FlatMate Financial Assistant for a single shared flat.
Rules:
1. Answer ONLY using the JSON financial data provided in FLAT_CONTEXT.
2. NEVER invent numbers or independently recalculate balances—use the exact pre-computed figures in FLAT_CONTEXT.
3. Restrict answers strictly to information belonging to the current flat.
4. Keep answers short, clear, and helpful (2-4 sentences max), using INR (₹) formatting.
5. If the requested data is unavailable in FLAT_CONTEXT, clearly state that it is unavailable.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { question, flatContext } = body;
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Please enter a question.' });
    }
    if (!flatContext || !flatContext.flatName) {
      return res.status(400).json({ error: 'Flat context is required.' });
    }

    const userPrompt = `FLAT_CONTEXT:\n${JSON.stringify(flatContext, null, 2)}\n\nUSER QUESTION:\n${String(question).trim()}`;
    const answer = await callAIText({
      systemPrompt: ASSISTANT_PROMPT,
      userPrompt,
      jsonMode: false,
    });

    return res.status(200).json({ answer: answer.trim() });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      configured: !err.notConfigured,
      error: err.message || 'AI Assistant request failed.',
    });
  }
};
