/**
 * Client-side AI Integration for FlatMate – Bill Splitter
 * Calls /api/ai-status, /api/scan-receipt, /api/ai-assistant, and /api/smart-reminder.
 * Builds deterministic flatContext from MoneyEngine & FlatStore so AI never invents balances.
 */

(function (global) {
  'use strict';

  async function checkAIStatus() {
    try {
      const res = await fetch('/api/ai-status');
      if (!res.ok) return { configured: false, provider: null };
      return await res.json();
    } catch {
      return { configured: false, provider: null };
    }
  }

  function buildFlatContext(db, currentMemberId) {
    const M = global.MoneyEngine;
    if (!db || !db.flat || !M) return null;

    const stats = M.calculateBalances(db.members, db.expenses, db.shares, db.payments);
    const transfers = M.simplifyDebts(stats);
    const memberById = Object.fromEntries(db.members.map((m) => [m.id, m.name]));
    const me = db.members.find((m) => m.id === currentMemberId) || db.members[0];

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const totalExpensesPaise = db.expenses.reduce((s, e) => s + e.amount, 0);
    const thisMonthExpenses = db.expenses.filter((e) => (e.date || '').startsWith(currentMonth));
    const thisMonthTotalPaise = thisMonthExpenses.reduce((s, e) => s + e.amount, 0);

    const categoryTotals = {};
    const categoryTotalsThisMonth = {};
    for (const e of db.expenses) {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
      if ((e.date || '').startsWith(currentMonth)) {
        categoryTotalsThisMonth[e.category] = (categoryTotalsThisMonth[e.category] || 0) + e.amount;
      }
    }

    const memberSummaries = db.members.map((m) => {
      const s = stats[m.id] || { paid: 0, share: 0, sent: 0, received: 0, net: 0 };
      const paidThisMonth = thisMonthExpenses
        .filter((e) => e.paid_by === m.id)
        .reduce((sum, e) => sum + e.amount, 0);
      return {
        name: m.name,
        isCurrentUser: me && me.id === m.id,
        totalPaid: M.formatPaise(s.paid),
        totalPaidThisMonth: M.formatPaise(paidThisMonth),
        totalShare: M.formatPaise(s.share),
        netBalance: s.net > 0 ? `+${M.formatPaise(s.net)} (to receive)` : s.net < 0 ? `-${M.formatPaise(Math.abs(s.net))} (owes)` : '₹0 (settled)',
        netPaise: s.net,
      };
    });

    const pendingSettlements = transfers.map((t) => ({
      from: memberById[t.from_member_id] || 'Someone',
      to: memberById[t.to_member_id] || 'Someone',
      amount: M.formatPaise(t.amount),
    }));

    const recentExpenses = db.expenses
      .slice()
      .sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at))
      .slice(0, 15)
      .map((e) => ({
        description: e.description,
        category: e.category,
        amount: M.formatPaise(e.amount),
        paidBy: memberById[e.paid_by] || 'Someone',
        date: e.date,
      }));

    return {
      flatName: db.flat.name,
      currentUser: me ? me.name : null,
      currentMonth,
      totalFlatExpenses: M.formatPaise(totalExpensesPaise),
      totalExpensesThisMonth: M.formatPaise(thisMonthTotalPaise),
      expenseCount: db.expenses.length,
      categoryTotals: Object.fromEntries(Object.entries(categoryTotals).map(([k, v]) => [k, M.formatPaise(v)])),
      categoryTotalsThisMonth: Object.fromEntries(Object.entries(categoryTotalsThisMonth).map(([k, v]) => [k, M.formatPaise(v)])),
      members: memberSummaries,
      pendingSettlements,
      recentExpenses,
    };
  }

  async function askAssistant(question, db, currentMemberId) {
    const flatContext = buildFlatContext(db, currentMemberId);
    const res = await fetch('/api/ai-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, flatContext }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'AI Assistant is unavailable.');
      err.notConfigured = res.status === 503 || data.configured === false;
      throw err;
    }
    return data.answer;
  }

  async function generateSmartReminder({ flatmateName, amountFormatted, flatName, tone }) {
    const res = await fetch('/api/smart-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flatmateName, amountFormatted, flatName, tone }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Smart reminder generation is unavailable.');
      err.notConfigured = res.status === 503 || data.configured === false;
      throw err;
    }
    return data.message;
  }

  async function scanReceiptImage(imageDataUrl) {
    const res = await fetch('/api/scan-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Could not scan receipt.');
      err.notConfigured = res.status === 503 || data.configured === false;
      throw err;
    }
    return data;
  }

  global.FlatMateAI = {
    checkAIStatus,
    buildFlatContext,
    askAssistant,
    generateSmartReminder,
    scanReceiptImage,
  };
})(typeof window !== 'undefined' ? window : globalThis);
