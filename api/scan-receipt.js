const { callAIText } = require('./_ai-helper');

const RECEIPT_PROMPT = `You read Indian grocery, food delivery, utility, and restaurant receipt photos.
Return STRICT JSON matching:
{
  "store": "string or null",
  "category": "Groceries | Electricity | Rent | Wi-Fi | Food | Cleaning | Transport | Other",
  "date": "YYYY-MM-DD or null",
  "items": [{ "name": "string", "price": number_in_rupees }],
  "taxFee": number_in_rupees,
  "discount": number_in_rupees_positive,
  "total": number_in_rupees or null
}
Rules:
- Never invent missing values. If a field is unreadable, return null (or [] for items).
- Combine CGST, SGST, IGST, delivery fee, handling fee, and packaging charge into taxFee.
- Combine coupons/offers/savings into discount (positive number).
- Only include items that are actually readable on the receipt.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { imageDataUrl } = body;
    if (!imageDataUrl || typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Please upload a valid receipt image.' });
    }

    const raw = await callAIText({
      systemPrompt: RECEIPT_PROMPT,
      userPrompt: 'Extract the receipt total, date, merchant/shop name, and readable items with prices.',
      imageDataUrl,
      jsonMode: true,
    });

    const cleaned = String(raw)
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) {
        return res.status(422).json({
          error: 'Could not read receipt details from this image. Please try a clearer photo or enter manually.',
        });
      }
      parsed = JSON.parse(match[0]);
    }
    return res.status(200).json(parsed);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      configured: !err.notConfigured,
      error: err.message || 'Could not read receipt.',
    });
  }
};
