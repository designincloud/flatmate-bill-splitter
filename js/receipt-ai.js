/**
 * Receipt AI Parser & Past-Item Suggestion Engine
 *
 * Privacy guarantee: receipt photos are NEVER saved to localStorage or any database.
 * They are processed in volatile memory only and discarded immediately.
 *
 * Supports:
 * 1. Optional live AI gateway endpoint (window.RECEIPT_AI_ENDPOINT) for Lovable AI / Gemini Vision.
 * 2. Smart client-side parser for Indian grocery/food/utility receipts (raw text or sample receipts).
 * 3. History-based member suggestions for each item (token similarity against this flat's past Items;
 *    when no history matches, defaults to everyone).
 */

(function (global) {
  'use strict';

  const STOPWORDS = new Set([
    'the', 'and', 'for', 'with', 'pack', 'pcs', 'pc', 'qty', 'net', 'wt', 'mrp',
    'fresh', 'premium', 'classic', 'small', 'large', 'medium', 'combo', 'regular',
    'kg', 'g', 'gm', 'gms', 'ml', 'l', 'ltr', 'litre', 'liter', 'of', 'in', 'a', 'an',
  ]);

  const SAMPLE_RECEIPTS = [
    {
      id: 'blinkit_grocery',
      label: 'Blinkit Grocery',
      store: 'Blinkit Quick Grocery',
      category: 'Grocery',
      note: 'Includes taxes, delivery fee, coupon & past-item matches',
      date: () => global.FlatStore ? global.FlatStore.todayISO() : '2026-12-27',
      items: [
        { name: 'Amul Gold Milk 500ml', price: 6600 },
        { name: 'White Eggs 12 pcs', price: 11200 },
        { name: 'Fresh Malai Paneer 200g', price: 9800 },
        { name: 'Chicken Tikka Cut 500g', price: 19500 },
        { name: 'Basmati Rice 2kg', price: 22000 },
        { name: 'Dishwash Liquid Gel', price: 11500 },
      ],
      taxFeePaise: 5400,    // ₹34 GST + ₹20 handling/delivery
      discountPaise: 6000,  // ₹60 promo
      totalPaise: 80000,    // exact ₹800.00 (806 + 54 - 60 = 800)
    },
    {
      id: 'swiggy_dinner',
      label: 'Swiggy Dinner',
      store: 'Swiggy — Meghana Foods',
      category: 'Food order',
      note: 'Shows total mismatch warning demo (₹15 rounding/packaging diff)',
      date: () => global.FlatStore ? global.FlatStore.todayISO() : '2026-12-27',
      items: [
        { name: 'Chicken Biryani Boneless', price: 34000 },
        { name: 'Paneer Butter Masala', price: 28000 },
        { name: 'Butter Naan (4 pcs)', price: 16000 },
        { name: 'Masala Chaas', price: 8000 },
      ],
      taxFeePaise: 7500,    // ₹43 GST + ₹32 delivery fee
      discountPaise: 10000, // ₹100 SWIGGYIT coupon
      totalPaise: 85000,    // Intentionally ₹15 higher than computed ₹835 so mismatch warning is visible!
    },
    {
      id: 'dmart_essentials',
      label: 'DMart Run',
      store: 'DMart Ready Essentials',
      category: 'Grocery',
      note: 'Household staples with GST',
      date: () => global.FlatStore ? global.FlatStore.todayISO() : '2026-12-27',
      items: [
        { name: 'Aashirvaad Atta 5kg', price: 25500 },
        { name: 'Surf Excel Matic 1kg', price: 23000 },
        { name: 'Fortune Sunflower Oil 1L', price: 14500 },
        { name: 'Tata Salt 1kg', price: 2800 },
      ],
      taxFeePaise: 3200,
      discountPaise: 0,
      totalPaise: 69000,
    },
  ];

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+(ml|g|gm|kg|l|pc|pcs)?$/.test(tok));
  }

  /**
   * Compute similarity score between two item names (0 to 1).
   */
  function itemSimilarity(a, b) {
    const tokensA = tokenize(a);
    const tokensB = tokenize(b);
    if (tokensA.length === 0 || tokensB.length === 0) return 0;

    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    let matches = 0;

    for (const ta of setA) {
      if (setB.has(ta)) {
        matches += 1;
      } else {
        // partial stem match (e.g. egg/eggs, noodle/noodles, tomato/tomatoes)
        for (const tb of setB) {
          if (ta.length >= 3 && tb.length >= 3 && (ta.startsWith(tb) || tb.startsWith(ta))) {
            matches += 0.85;
            break;
          }
        }
      }
    }

    const denom = setA.size + setB.size;
    return denom > 0 ? (2 * matches) / denom : 0;
  }

  /**
   * Suggest which flatmates share an extracted item, based on this flat's past Item records.
   * Rules:
   * - Search past items newest first (by expense date/created_at if available).
   * - Only keep member IDs that still exist in currentMembers.
   * - If a sufficiently similar past item is found (score >= 0.34), suggest its members.
   * - With no history match, select everyone.
   */
  function suggestMembersForItem(itemName, pastItems, currentMembers, expensesById) {
    const allMemberIds = currentMembers.map((m) => m.id);
    const validIds = new Set(allMemberIds);

    if (!pastItems || pastItems.length === 0 || !itemName) {
      return {
        assigned_member_ids: allMemberIds,
        source: 'default',
        matched_item_name: null,
      };
    }

    let bestScore = 0;
    let bestItem = null;
    let bestTime = '';

    for (const past of pastItems) {
      if (!past.name || !Array.isArray(past.assigned_member_ids) || past.assigned_member_ids.length === 0) {
        continue;
      }
      const validAssignees = past.assigned_member_ids.filter((id) => validIds.has(id));
      if (validAssignees.length === 0) continue;

      const score = itemSimilarity(itemName, past.name);
      const exp = expensesById ? expensesById[past.expense_id] : null;
      const t = (exp && (exp.date + exp.created_at)) || '';

      if (score > bestScore + 0.01 || (Math.abs(score - bestScore) <= 0.01 && score > 0 && t > bestTime)) {
        bestScore = score;
        bestItem = { ...past, validAssignees };
        bestTime = t;
      }
    }

    if (bestItem && bestScore >= 0.33) {
      return {
        assigned_member_ids: bestItem.validAssignees,
        source: 'history',
        matched_item_name: bestItem.name,
        confidence: Math.round(bestScore * 100),
      };
    }

    return {
      assigned_member_ids: allMemberIds,
      source: 'default',
      matched_item_name: null,
    };
  }

  function guessCategory(storeName, items) {
    const hay = `${storeName || ''} ${(items || []).map((i) => i.name).join(' ')}`.toLowerCase();
    if (/swiggy\s*instamart|blinkit|zepto|bigbasket|dmart|grocery|supermarket|mart|kirana|milk|atta|paneer|eggs|rice|vegetables|fruits/.test(hay)) {
      return 'Grocery';
    }
    if (/swiggy|zomato|biryani|pizza|burger|restaurant|cafe|foods|kitchen|dhaba|naan|curry|dosa|idli/.test(hay)) {
      return 'Food order';
    }
    if (/bescom|msedcl|tata power|electricity|power|units|kwh|eb bill/.test(hay)) {
      return 'Electricity';
    }
    if (/airtel|jiofiber|act fibernet|broadband|wi-?fi|internet/.test(hay)) {
      return 'Wi-Fi';
    }
    if (/laundry|dry clean|tumbledry|wash/.test(hay)) {
      return 'Laundry';
    }
    if (/urban company|cleaning|maid|broom|mop/.test(hay)) {
      return 'Cleaning';
    }
    if (/rent|landlord|maintenance/.test(hay)) {
      return 'Rent';
    }
    return 'Misc';
  }

  /**
   * Parse pasted/OCR receipt text into structured Indian receipt fields (in integer paise).
   * Handles lines like:
   *   Amul Milk 1L        66.00
   *   Paneer 200g    ₹95
   *   CGST + SGST    34.50
   *   Delivery Fee   25
   *   Discount       -50.00
   *   Total          ₹420.50
   */
  function parseReceiptText(rawText) {
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      throw new Error('No readable text found on receipt.');
    }

    const items = [];
    let taxFeePaise = 0;
    let discountPaise = 0;
    let totalPaise = null;
    let date = global.FlatStore ? global.FlatStore.todayISO() : '';
    let store = '';

    const moneyRegex = /([+\-−]?)\s*(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*$/i;
    const dateRegex = /(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})|(\d{1,2})[-\/](\d{1,2})[-\/](\d{2,4})/;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Detect date
      const dm = line.match(dateRegex);
      if (dm) {
        if (dm[1]) {
          date = `${dm[1]}-${dm[2].padStart(2, '0')}-${dm[3].padStart(2, '0')}`;
        } else {
          const y = dm[6].length === 2 ? `20${dm[6]}` : dm[6];
          date = `${y}-${dm[5].padStart(2, '0')}-${dm[4].padStart(2, '0')}`;
        }
        if (/date|dated|time|^\d{1,4}[-\/]/i.test(line)) {
          continue;
        }
      }

      const mm = line.match(moneyRegex);
      if (!mm) {
        if (!store && i < 2 && line.length >= 3 && !/invoice|tax|receipt|bill|gstin|order|date|phone/i.test(line)) {
          store = line.replace(/\s+/g, ' ').slice(0, 48);
        }
        continue;
      }

      const sign = mm[1];
      const numStr = mm[2].replace(/,/g, '');
      const paise = global.MoneyEngine.rupeesToPaise(numStr);
      if (paise === null || paise === 0) continue;

      const label = line.slice(0, mm.index).replace(/[:\-–—x×\s]+$/i, '').trim();
      if (!label) continue;
      const lower = label.toLowerCase();

      if (/grand\s*total|net\s*payable|amount\s*paid|total\s*payable|to\s*pay|^total\b|bill\s*total/.test(lower)) {
        totalPaise = paise;
      } else if (/sub\s*total|item\s*total|items\s*total/.test(lower)) {
        // skip subtotal row to avoid double-counting
        continue;
      } else if (/discount|coupon|promo|savings|offer|cashback|off\b/.test(lower) || sign === '-' || sign === '−') {
        discountPaise += paise;
      } else if (/gst|cgst|sgst|igst|tax|vat|delivery|handling|packaging|packing|platform\s*fee|service\s*charge|surge|rain\s*fee|convenience|tip\b/.test(lower)) {
        taxFeePaise += paise;
      } else if (/^(qty|no\.?|phone|gstin|order\s*id|pin|table)/i.test(lower)) {
        continue;
      } else {
        const cleanName = label.replace(/^\d+\s*[x×]\s*/i, '').trim();
        if (cleanName.length >= 2) {
          items.push({ name: cleanName, price: paise });
        }
      }
    }

    const itemsSum = items.reduce((s, it) => s + it.price, 0);
    if (totalPaise === null) {
      totalPaise = Math.max(0, itemsSum + taxFeePaise - discountPaise);
    }

    if (items.length === 0 && totalPaise === 0) {
      throw new Error('Could not find items or prices in this receipt.');
    }

    return {
      store: store || 'Receipt expense',
      category: guessCategory(store, items),
      date,
      items,
      taxFeePaise,
      discountPaise,
      totalPaise,
      mode: 'local_parser',
    };
  }

  /**
   * Scan a receipt photo File object.
   * IMPORTANT: The photo is NEVER saved anywhere. Only transient base64 is sent if a live
   * RECEIPT_AI_ENDPOINT is configured, then discarded from memory immediately.
   *
   * Returns { ok, result?, error?, requiresManualOrSample? }.
   */
  async function compressImageToDataUrl(file, maxDim = 1600, quality = 0.82) {
    const rawDataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the image file.'));
      reader.readAsDataURL(file);
    });

    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      return rawDataUrl;
    }

    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width <= maxDim && height <= maxDim && rawDataUrl.length < 1_500_000) {
            resolve(rawDataUrl);
            return;
          }
          const scale = Math.min(1, maxDim / Math.max(width, height));
          const targetW = Math.max(1, Math.round(width * scale));
          const targetH = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  }

  async function scanReceiptPhoto(file) {
    if (!file) {
      return { ok: false, error: 'No photo selected.' };
    }
    if (!file.type || !file.type.startsWith('image/')) {
      return { ok: false, error: 'Please upload a photo (JPG, PNG, or WebP).' };
    }

    const endpoint = global.RECEIPT_AI_ENDPOINT || '/api/scan-receipt';
    if (endpoint) {
      try {
        const dataUrl = await compressImageToDataUrl(file);

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 28000) : null;
        let response;
        try {
          response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageDataUrl: dataUrl }),
            ...(controller ? { signal: controller.signal } : {}),
          });
        } finally {
          if (timer) clearTimeout(timer);
        }

        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(json.error || `AI scan failed (HTTP ${response.status}).`);
        }

        return {
          ok: true,
          result: {
            store: json.store || json.description || 'Receipt expense',
            category: json.category || guessCategory(json.store, json.items),
            date: json.date || (global.FlatStore ? global.FlatStore.todayISO() : ''),
            items: Array.isArray(json.items)
              ? json.items.map((it) => ({
                  name: String(it.name || '').trim(),
                  price: global.MoneyEngine.rupeesToPaise(it.price) ?? Math.round(it.pricePaise || 0),
                }))
              : [],
            taxFeePaise: global.MoneyEngine.rupeesToPaise(json.taxFee) ?? Math.round(json.taxFeePaise || 0),
            discountPaise: global.MoneyEngine.absRupeesToPaise(json.discount ?? 0) || Math.round(json.discountPaise || 0),
            totalPaise: json.total !== null && json.total !== undefined
              ? (global.MoneyEngine.rupeesToPaise(json.total) ?? Math.round(json.totalPaise || 0))
              : 0,
            mode: 'live_ai',
          },
        };
      } catch (err) {
        return {
          ok: false,
          error: `${err.message} Your photo was NOT stored. You can enter the expense manually or paste receipt text.`,
          requiresManualOrSample: true,
        };
      }
    }

    // No live Lovable AI endpoint connected in this standalone build — fail gracefully
    // without pretending fake AI OCR read the user's actual pixels!
    return {
      ok: false,
      error: 'Live AI vision isn\'t connected in this offline build (no Lovable AI key attached). Your photo was NOT stored. You can enter the expense manually, paste receipt text to auto-parse, or load a sample receipt to test item suggestions and proportional tax splits.',
      requiresManualOrSample: true,
    };
  }

  /**
   * Apply flat history-based member suggestions to every item in a parsed receipt.
   */
  function attachSuggestions(parsedReceipt, db) {
    const expensesById = {};
    for (const e of (db.expenses || [])) expensesById[e.id] = e;

    const items = (parsedReceipt.items || []).map((it, idx) => {
      const suggestion = suggestMembersForItem(it.name, db.items || [], db.members || [], expensesById);
      return {
        id: `scan_item_${Date.now()}_${idx}`,
        name: it.name,
        price: Math.round(it.price || 0),
        assigned_member_ids: suggestion.assigned_member_ids,
        suggestion_source: suggestion.source, // 'history' | 'default'
        matched_item_name: suggestion.matched_item_name,
      };
    });

    return {
      ...parsedReceipt,
      items,
    };
  }

  const ReceiptAI = {
    SAMPLE_RECEIPTS,
    tokenize,
    itemSimilarity,
    suggestMembersForItem,
    guessCategory,
    parseReceiptText,
    scanReceiptPhoto,
    attachSuggestions,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReceiptAI;
  } else {
    global.ReceiptAI = ReceiptAI;
  }
})(typeof window !== 'undefined' ? window : globalThis);
