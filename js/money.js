/**
 * Money & Balance Calculation Engine (integer paise only)
 * All values stored and computed in whole paise to eliminate floating-point drift.
 */

(function (global) {
  'use strict';

  /**
   * Parse a user-entered rupee string/number into whole integer paise.
   * Returns null if invalid or negative.
   */
  function rupeesToPaise(input) {
    if (input === null || input === undefined) return null;
    const cleaned = String(input).replace(/[₹,\s]/g, '').trim();
    if (cleaned === '') return null;
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
    const parts = cleaned.split('.');
    const rupees = parseInt(parts[0], 10);
    const paiseStr = (parts[1] || '').padEnd(2, '0').slice(0, 2);
    const paise = parseInt(paiseStr, 10);
    const total = rupees * 100 + paise;
    return Number.isSafeInteger(total) ? total : null;
  }

  /**
   * Parse a possibly negative rupee string (e.g. discount) into integer paise (non-negative magnitude).
   */
  function absRupeesToPaise(input) {
    if (input === null || input === undefined) return 0;
    const cleaned = String(input).replace(/[₹,\s\-]/g, '').trim();
    if (cleaned === '') return 0;
    const val = rupeesToPaise(cleaned);
    return val === null ? 0 : val;
  }

  /**
   * Format integer paise as Indian Rupee display string (e.g. ₹1,250 or ₹33.34).
   * Omits .00 when exact whole rupees unless alwaysDecimals is true.
   */
  function formatPaise(paise, opts) {
    const options = opts || {};
    const abs = Math.abs(Math.round(paise));
    const rupees = Math.floor(abs / 100);
    const rem = abs % 100;
    const formattedRupees = formatIndianNumber(rupees);
    const showDecimals = options.alwaysDecimals || rem !== 0;
    const numStr = showDecimals
      ? `${formattedRupees}.${String(rem).padStart(2, '0')}`
      : formattedRupees;
    const prefix = options.showSign && paise > 0 ? '+' : paise < 0 && !options.unsigned ? '−' : '';
    return `${prefix}₹${numStr}`;
  }

  /**
   * Format an integer rupee value using the Indian numbering system (1,23,456).
   */
  function formatIndianNumber(n) {
    const s = String(Math.floor(Math.abs(n)));
    if (s.length <= 3) return s;
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return `${rest},${last3}`;
  }

  /**
   * Convert integer paise into a plain input string (e.g. "450" or "33.34").
   */
  function paiseToInput(paise) {
    const abs = Math.abs(Math.round(paise));
    const rupees = Math.floor(abs / 100);
    const rem = abs % 100;
    if (rem === 0) return String(rupees);
    return `${rupees}.${String(rem).padStart(2, '0')}`;
  }

  /**
   * Split an integer paise amount equally among memberIds.
   * Leftover paise are distributed one at a time in member order so totals always match.
   * Returns array of { member_id, amount }.
   */
  function splitEqual(totalPaise, memberIds) {
    const total = Math.round(totalPaise);
    const n = memberIds.length;
    if (n === 0) return [];
    const base = Math.floor(total / n);
    let remainder = total - base * n;
    return memberIds.map((memberId) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return { member_id: memberId, amount: base + extra };
    });
  }

  /**
   * Allocate targetPaise proportionally according to weightsMap (member_id -> weight >= 0).
   * Uses the largest-remainder (Hamilton) method in integer paise so the allocated sum
   * ALWAYS matches targetPaise exactly.
   * If all weights are zero, falls back to equal split across all keys.
   */
  function allocateProportional(targetPaise, weightsByMember) {
    const target = Math.round(targetPaise);
    const entries = Object.entries(weightsByMember);
    if (entries.length === 0 || target === 0) {
      const zeroMap = {};
      for (const [id] of entries) zeroMap[id] = 0;
      return zeroMap;
    }

    const totalWeight = entries.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
    if (totalWeight === 0) {
      const ids = entries.map(([id]) => id);
      const eq = splitEqual(target, ids);
      const out = {};
      for (const s of eq) out[s.member_id] = s.amount;
      return out;
    }

    const provisional = entries.map(([id, w], idx) => {
      const exact = (target * Math.max(0, w)) / totalWeight;
      const floored = Math.floor(exact);
      return { id, floored, frac: exact - floored, idx };
    });

    const sumFloored = provisional.reduce((s, p) => s + p.floored, 0);
    let leftover = target - sumFloored;

    // Sort by largest fractional remainder, deterministic tie-break by original index
    const ranked = provisional
      .slice()
      .sort((a, b) => b.frac - a.frac || a.idx - b.idx);

    const bonus = new Set();
    for (let i = 0; i < leftover; i++) {
      bonus.add(ranked[i % ranked.length].id);
    }

    const result = {};
    for (const p of provisional) {
      result[p.id] = p.floored + (bonus.has(p.id) ? 1 : 0);
    }
    return result;
  }

  /**
   * Compute itemized shares for a scanned receipt:
   * - Each item is split equally among its assigned_member_ids (leftover paise 1 at a time)
   * - Taxes/fees are divided proportionally to each person's item subtotal
   * - Discounts are divided proportionally to each person's item subtotal
   *
   * Returns:
   * {
   *   itemsTotal,
   *   computedTotal, // itemsTotal + taxFeePaise - discountPaise
   *   byMember: { [memberId]: { items, tax, discount, total } },
   *   shares: [{ member_id, amount }] // non-zero (or all involved) shares summing exactly to computedTotal
   * }
   */
  function calculateItemizedShares(items, taxFeePaise, discountPaise, allMemberIds) {
    const itemSubtotals = {};
    const involvedSet = new Set();

    for (const item of items) {
      const price = Math.max(0, Math.round(item.price || 0));
      const assignees = (item.assigned_member_ids && item.assigned_member_ids.length > 0)
        ? item.assigned_member_ids
        : allMemberIds;
      if (assignees.length === 0) continue;
      const splits = splitEqual(price, assignees);
      for (const s of splits) {
        involvedSet.add(s.member_id);
        itemSubtotals[s.member_id] = (itemSubtotals[s.member_id] || 0) + s.amount;
      }
    }

    const itemsTotal = Object.values(itemSubtotals).reduce((a, b) => a + b, 0);
    const safeTax = Math.max(0, Math.round(taxFeePaise || 0));
    const safeDiscount = Math.max(0, Math.round(discountPaise || 0));

    // Only allocate tax & discount among people who have items (or all members if itemsTotal === 0)
    const allocWeights = {};
    const weightKeys = itemsTotal > 0 ? Array.from(involvedSet) : allMemberIds;
    for (const mid of weightKeys) {
      allocWeights[mid] = itemSubtotals[mid] || 0;
    }

    const taxAlloc = allocateProportional(safeTax, allocWeights);
    const discAlloc = allocateProportional(safeDiscount, allocWeights);

    const byMember = {};
    const shares = [];
    let clampedDiscTotal = 0;
    const allIds = new Set([...allMemberIds, ...Object.keys(itemSubtotals)]);

    for (const mid of allIds) {
      const it = itemSubtotals[mid] || 0;
      const tx = taxAlloc[mid] || 0;
      const ds = discAlloc[mid] || 0;
      const total = it + tx - ds;
      clampedDiscTotal += ds;
      if (it > 0 || tx > 0 || ds > 0) {
        byMember[mid] = { items: it, tax: tx, discount: ds, total };
        shares.push({ member_id: mid, amount: total });
      }
    }

    const computedTotal = itemsTotal + safeTax - clampedDiscTotal;

    // Handle edge case where a huge discount makes a single share negative:
    // keep exact math intact for sum invariant, and expose flag.
    const hasNegativeShare = shares.some((s) => s.amount < 0);

    return {
      itemsTotal,
      taxFeePaise: safeTax,
      discountPaise: safeDiscount,
      computedTotal,
      byMember,
      shares,
      hasNegativeShare,
    };
  }

  /**
   * Calculate each member's net balance and summary stats from raw records.
   * Formula:
   *   Net balance = paid for expenses − own shares + payments sent − payments received
   * Only payments with status === 'paid' count ('disputed' payments are ignored, restoring balance).
   */
  function calculateBalances(members, expenses, shares, payments) {
    const stats = {};
    for (const m of members) {
      stats[m.id] = {
        member_id: m.id,
        name: m.name,
        paid: 0,
        share: 0,
        sent: 0,
        received: 0,
        net: 0,
      };
    }

    const validExpenseIds = new Set();
    for (const exp of expenses) {
      validExpenseIds.add(exp.id);
      if (stats[exp.paid_by]) {
        stats[exp.paid_by].paid += Math.round(exp.amount);
      }
    }

    for (const sh of shares) {
      if (!validExpenseIds.has(sh.expense_id)) continue;
      if (stats[sh.member_id]) {
        stats[sh.member_id].share += Math.round(sh.amount);
      }
    }

    for (const p of payments) {
      if (p.status !== 'paid') continue;
      const amt = Math.round(p.amount);
      if (stats[p.from_member_id]) {
        stats[p.from_member_id].sent += amt;
      }
      if (stats[p.to_member_id]) {
        stats[p.to_member_id].received += amt;
      }
    }

    for (const m of members) {
      const s = stats[m.id];
      s.net = s.paid - s.share + s.sent - s.received;
    }

    return stats;
  }

  /**
   * Suggest the fewest payments needed to settle all balances (greedy min-cash-flow).
   * Returns array of { from_member_id, to_member_id, amount } (positive integer paise).
   */
  function simplifyDebts(balanceStats) {
    const debtors = [];
    const creditors = [];

    for (const s of Object.values(balanceStats)) {
      if (s.net < 0) {
        debtors.push({ id: s.member_id, amount: -s.net });
      } else if (s.net > 0) {
        creditors.push({ id: s.member_id, amount: s.net });
      }
    }

    const transfers = [];
    // Sort descending for greedy fewest-payments matching (optimal for 3-4 flatmates)
    while (debtors.length > 0 && creditors.length > 0) {
      debtors.sort((a, b) => b.amount - a.amount);
      creditors.sort((a, b) => b.amount - a.amount);

      const debtor = debtors[0];
      const creditor = creditors[0];
      const pay = Math.min(debtor.amount, creditor.amount);

      if (pay > 0) {
        transfers.push({
          from_member_id: debtor.id,
          to_member_id: creditor.id,
          amount: pay,
        });
      }

      debtor.amount -= pay;
      creditor.amount -= pay;

      if (debtor.amount === 0) debtors.shift();
      if (creditor.amount === 0) creditors.shift();
    }

    return transfers;
  }

  /**
   * Split an integer paise amount by percentages for each participant.
   * Validates that percentages sum to 100% (within 0.01% tolerance) and allocates
   * integer paise deterministically via largest-remainder so the sum equals totalPaise.
   * Returns { valid, sumPercentage, shares: [{ member_id, amount, percentage }] }.
   */
  function splitByPercentage(totalPaise, entries) {
    const total = Math.round(totalPaise);
    const clean = (entries || []).map((e) => ({
      member_id: e.member_id,
      percentage: Number(e.percentage) || 0,
    }));
    if (clean.length === 0) {
      return { valid: false, sumPercentage: 0, shares: [], error: 'Select at least one participant.' };
    }
    if (clean.some((e) => e.percentage < 0 || Number.isNaN(e.percentage))) {
      return { valid: false, sumPercentage: 0, shares: [], error: 'Percentages cannot be negative.' };
    }
    const sumPercentage = Math.round(clean.reduce((acc, e) => acc + e.percentage, 0) * 100) / 100;
    if (Math.abs(sumPercentage - 100) > 0.01) {
      return {
        valid: false,
        sumPercentage,
        shares: [],
        error: `Percentages must add up to 100% (currently ${sumPercentage}%).`,
      };
    }

    const weights = {};
    for (const e of clean) weights[e.member_id] = e.percentage;
    const allocated = allocateProportional(total, weights);
    const shares = clean.map((e) => ({
      member_id: e.member_id,
      amount: allocated[e.member_id] || 0,
      percentage: e.percentage,
    }));
    return { valid: true, sumPercentage, shares, error: null };
  }

  /**
   * Validate custom rupee amounts (in integer paise) against totalPaise.
   */
  function validateCustomAmounts(totalPaise, entries) {
    const total = Math.round(totalPaise);
    const clean = (entries || []).map((e) => ({
      member_id: e.member_id,
      amount: Math.round(e.amount || 0),
    }));
    if (clean.length === 0) {
      return { valid: false, sumPaise: 0, diffPaise: total, error: 'Select at least one participant.' };
    }
    if (clean.some((e) => e.amount < 0)) {
      return { valid: false, sumPaise: 0, diffPaise: total, error: 'Amounts cannot be negative.' };
    }
    const sumPaise = clean.reduce((acc, e) => acc + e.amount, 0);
    const diffPaise = total - sumPaise;
    if (diffPaise !== 0) {
      return {
        valid: false,
        sumPaise,
        diffPaise,
        error: `Custom amounts must equal ${formatPaise(total)} (currently ${formatPaise(sumPaise)}).`,
      };
    }
    return { valid: true, sumPaise, diffPaise: 0, shares: clean, error: null };
  }

  /**
   * Build the WhatsApp / copyable reminder message for a pending transfer.
   */
  function buildWhatsAppMessage(debtorName, amountPaise) {
    const amtStr = formatPaise(amountPaise);
    return `Hey ${debtorName}! Just a friendly reminder that ${amtStr} is pending for our shared flat expenses. Whenever convenient, please settle it. Thanks!`;
  }

  const MoneyEngine = {
    rupeesToPaise,
    absRupeesToPaise,
    formatPaise,
    formatIndianNumber,
    paiseToInput,
    splitEqual,
    splitByPercentage,
    validateCustomAmounts,
    allocateProportional,
    calculateItemizedShares,
    calculateBalances,
    simplifyDebts,
    buildWhatsAppMessage,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MoneyEngine;
  } else {
    global.MoneyEngine = MoneyEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
