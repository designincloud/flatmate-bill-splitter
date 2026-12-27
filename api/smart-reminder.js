const { callAIText } = require('./_ai-helper');

const REMINDER_PROMPT = `You write short, respectful WhatsApp payment reminder messages between flatmates sharing expenses in India.
Rules:
- Include the flatmate's name and the exact outstanding amount provided.
- Match the requested tone: "friendly", "polite", or "casual".
- Keep it under 2-3 short sentences, natural and ready to send.
- Return ONLY the message text with no quotes or extra commentary.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { flatmateName, amountFormatted, flatName, tone } = body;
    if (!flatmateName || !amountFormatted) {
      return res.status(400).json({ error: 'flatmateName and amountFormatted are required.' });
    }

    const validTone = ['friendly', 'polite', 'casual'].includes(tone) ? tone : 'friendly';
    const userPrompt = `Write a ${validTone} payment reminder for ${flatmateName} who owes ${amountFormatted} for shared expenses in flat "${flatName || 'our flat'}".`;

    const message = await callAIText({
      systemPrompt: REMINDER_PROMPT,
      userPrompt,
      jsonMode: false,
    });

    return res.status(200).json({ message: message.trim() });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      configured: !err.notConfigured,
      error: err.message || 'Smart reminder generation failed.',
    });
  }
};
