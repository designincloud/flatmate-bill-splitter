/**
 * Reference Edge Function for AI Receipt Scanning (Lovable AI Gateway / Gemini Vision)
 *
 * Security & privacy:
 * - Processes `imageDataUrl` purely in memory and discards it immediately after the API call.
 * - Never writes the photo to disk, database, or object storage.
 * - Returns structured JSON in rupees/paise; client always lets the user review & edit before saving.
 *
 * To enable in the frontend, set:
 *   window.RECEIPT_AI_ENDPOINT = "https://<your-project>.functions.supabase.co/scan-receipt";
 */

const PROMPT = `You read Indian grocery, food delivery, utility, and restaurant receipt photos.
Return STRICT JSON matching:
{
  "store": "string (short merchant name)",
  "category": "Rent | Electricity | Grocery | Food order | Wi-Fi | Laundry | Cleaning | Misc",
  "date": "YYYY-MM-DD",
  "items": [{ "name": "string", "price": number_in_rupees }],
  "taxFee": number_in_rupees,
  "discount": number_in_rupees_positive,
  "total": number_in_rupees
}
Combine CGST, SGST, IGST, delivery fee, handling fee, and packaging charge into taxFee.
Combine coupons/offers/savings into discount (positive number).
Do not invent items that aren't visible.`;

export async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const apiKey = Deno.env.get('LOVABLE_API_KEY') || Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    return Response.json({ error: 'AI key not configured on server.' }, { status: 503 });
  }

  const { imageDataUrl } = await req.json();
  if (!imageDataUrl || typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
    return Response.json({ error: 'Invalid image payload.' }, { status: 400 });
  }

  // Forward transient image to vision model (never persisted)
  const upstream = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Extract the receipt total, date, items with prices, taxes/fees, and discounts.' },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });

  if (!upstream.ok) {
    return Response.json({ error: `Vision API error (${upstream.status})` }, { status: 502 });
  }

  const data = await upstream.json();
  const raw = data?.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(raw);

  // Immediately discard imageDataUrl by returning only extracted structured fields
  return Response.json(parsed);
}
