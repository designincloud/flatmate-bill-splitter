/**
 * FlatMate – Bill Splitter — Main Application Controller
 *
 * Screens & Navigation:
 *   - Screen 1: Welcome / Start (Create a Flat / Join an Existing Flat)
 *   - Screen 2: Create or Join Flat (Invite code & link, 3-4 flatmates, validation)
 *   - Screen 3: Main Dashboard (Home tab: summary cards, quick actions, AI Assistant, recent 5)
 *   - Screen 4: Add / Edit Expense (Equal, Split by Participants, Custom ₹ / %, Receipt Scan)
 *   - Screen 5: Balances & Settlements (Balances tab: who owes whom, mark settled, history)
 *   - Screen 6: Expense History (Expenses tab: filters by category/flatmate/date, detail view)
 *   - Screen 7: Payment Reminders (Modal from Balances: Friendly/Polite/Casual, AI or template, WhatsApp/Copy)
 *   - Settings Tab: Members & Manager badge, Invite code, Switch user, AI status, Reset
 */

(function () {
  'use strict';

  const M = window.MoneyEngine;
  const S = window.FlatStore;
  const AI = window.ReceiptAI;
  const AIAPI = window.FlatMateAI;

  // --- SVG Icon Library ---
  const ICONS = {
    home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>',
    expenses: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    balances: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h14l-4-4"/><path d="M17 14H3l4 4"/></svg>',
    settings: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
    copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    camera: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    receipt: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    edit: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    whatsapp: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.5 7.4L3 20l1.2-5.3A8.4 8.4 0 1 1 21 11.5z"/></svg>',
    sparkles: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
    bolt: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h8l-1 8 10-12h-8z"/></svg>',
    bag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    utensils: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v7a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V3"/><path d="M7 12v9"/><path d="M17 3v18"/><path d="M17 3c2 2 3 5 3 8h-3"/></svg>',
    wifi: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/></svg>',
    car: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/></svg>',
    tag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a1.1 1.1 0 0 1 0 .8z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>',
    chevronRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  };

  function categoryIcon(catName) {
    const found = S.CATEGORIES.find((c) => c.id === catName);
    return ICONS[(found && found.icon) || 'tag'] || ICONS.tag;
  }

  function categoryColorClass(catName) {
    const slug = String(catName || 'other').toLowerCase().replace(/[^a-z0-9]/g, '');
    return `cat-${slug}`;
  }

  function avatarColorClass(memberId) {
    const idx = state.db.members.findIndex((m) => m.id === memberId);
    return `avatar-${idx >= 0 ? idx % 4 : 0}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatDateDisplay(iso) {
    if (!iso) return '';
    const today = S.todayISO();
    if (iso === today) return 'Today';
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (iso === yISO) return 'Yesterday';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  }

  function formatMonthLabel(ym) {
    if (!ym || ym === 'all') return 'All dates';
    const [y, m] = ym.split('-');
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  // --- App State ---
  const state = {
    db: S.loadDB(),
    currentMemberId: S.getCurrentMemberId(),
    screen: 'welcome', // 'welcome' | 'create_flat' | 'join_flat' | 'invite_share' | 'pick_member' | 'home' | 'add_expense' | 'scan_receipt' | 'balances' | 'expenses' | 'settings'
    aiStatus: { configured: false, provider: null, checked: false },
    aiPanelOpen: false,
    aiInput: '',
    aiLoading: false,
    aiMessages: [], // { role: 'user' | 'assistant' | 'error', text }
    filters: {
      category: 'all',
      memberId: 'all',
      dateMonth: 'all',
    },
    confirmDeleteExpenseId: null,
    createForm: {
      flatName: '',
      yourName: '',
      flatmates: ['', ''],
      error: '',
    },
    joinForm: {
      inviteCode: '',
      yourName: '',
      error: '',
    },
    addMemberName: '',
    addMemberError: '',
    expenseForm: null,
    scanDraft: null,
    modal: null,
    toast: null,
  };

  let toastTimer = null;

  function showToast(message, actionLabel, onAction) {
    if (toastTimer) clearTimeout(toastTimer);
    state.toast = { message, actionLabel: actionLabel || null, onAction: onAction || null };
    renderToast();
    toastTimer = setTimeout(() => {
      state.toast = null;
      renderToast();
    }, actionLabel ? 5000 : 3000);
  }

  function getMember(id) {
    return state.db.members.find((m) => m.id === id) || null;
  }

  function getMemberName(id) {
    const m = getMember(id);
    return m ? m.name : 'Someone';
  }

  function getMe() {
    return getMember(state.currentMemberId) || state.db.members[0] || null;
  }

  function isManager(member) {
    if (!member || !state.db.flat) return false;
    if (state.db.flat.created_by) return state.db.flat.created_by === member.id;
    return Boolean(member.is_manager);
  }

  function getDerived() {
    const stats = M.calculateBalances(
      state.db.members,
      state.db.expenses,
      state.db.shares,
      state.db.payments
    );
    const transfers = M.simplifyDebts(stats);
    const me = getMe();
    const myStats = me ? stats[me.id] : { paid: 0, share: 0, sent: 0, received: 0, net: 0 };
    const totalExpenses = state.db.expenses.reduce((s, e) => s + e.amount, 0);
    return { stats, transfers, me, myStats, totalExpenses };
  }

  function resetExpenseForm(existingExpense) {
    const allIds = state.db.members.map((m) => m.id);
    const me = getMe();
    if (existingExpense) {
      const expShares = state.db.shares.filter((s) => s.expense_id === existingExpense.id);
      const expItems = state.db.items.filter((it) => it.expense_id === existingExpense.id);
      const customAmounts = {};
      const customPercents = {};
      for (const m of state.db.members) {
        customAmounts[m.id] = '';
        customPercents[m.id] = '';
      }
      for (const s of expShares) {
        customAmounts[s.member_id] = M.paiseToInput(s.amount);
        if (s.percentage !== null && s.percentage !== undefined) {
          customPercents[s.member_id] = String(s.percentage);
        }
      }
      let splitMethod = 'equal';
      let customMode = 'amount';
      if (existingExpense.split_type === 'participants') splitMethod = 'participants';
      else if (existingExpense.split_type === 'custom_percent') {
        splitMethod = 'custom';
        customMode = 'percent';
      } else if (existingExpense.split_type === 'custom_amount' || existingExpense.split_type === 'custom' || existingExpense.split_type === 'itemized') {
        splitMethod = 'custom';
        customMode = 'amount';
      } else if (expShares.length < allIds.length) {
        splitMethod = 'participants';
      }

      state.expenseForm = {
        editingId: existingExpense.id,
        amountStr: M.paiseToInput(existingExpense.amount),
        description: existingExpense.description,
        category: S.normalizeCategory(existingExpense.category),
        date: existingExpense.date,
        paid_by: existingExpense.paid_by,
        participant_ids: expShares.map((s) => s.member_id),
        split_method: splitMethod, // 'equal' | 'participants' | 'custom'
        custom_mode: customMode,   // 'amount' | 'percent'
        customAmounts,
        customPercents,
        items: expItems.map((it) => ({
          name: it.name,
          price: it.price,
          assigned_member_ids: it.assigned_member_ids.slice(),
        })),
        subtotal: existingExpense.subtotal,
        tax_fee: existingExpense.tax_fee || 0,
        discount: existingExpense.discount || 0,
        error: '',
        returnTo: 'expenses',
      };
      return;
    }

    const customAmounts = {};
    const customPercents = {};
    for (const m of state.db.members) {
      customAmounts[m.id] = '';
      customPercents[m.id] = '';
    }
    state.expenseForm = {
      editingId: null,
      amountStr: '',
      description: '',
      category: 'Groceries',
      date: S.todayISO(),
      paid_by: me ? me.id : allIds[0],
      participant_ids: allIds.slice(),
      split_method: 'equal', // 'equal' | 'participants' | 'custom'
      custom_mode: 'amount', // 'amount' | 'percent'
      customAmounts,
      customPercents,
      items: [],
      subtotal: null,
      tax_fee: 0,
      discount: 0,
      error: '',
      returnTo: 'home',
    };
  }

  function resetScanDraft() {
    const me = getMe();
    state.scanDraft = {
      phase: 'upload', // 'upload' | 'scanning' | 'review' | 'error'
      error: '',
      fileName: '',
      pasteText: '',
      showPasteBox: false,
      store: '',
      category: 'Groceries',
      date: S.todayISO(),
      paid_by: me ? me.id : (state.db.members[0] && state.db.members[0].id),
      totalStr: '',
      taxFeeStr: '0',
      discountStr: '0',
      items: [],
      mode: 'local_parser',
    };
  }

  // --- Initial Route Resolution ---
  function initScreen() {
    const inviteCode = S.parseInviteCodeFromURL();
    if (state.db.flat && state.db.members.length > 0) {
      if (inviteCode && inviteCode === state.db.flat.invite_code) {
        state.joinForm.inviteCode = inviteCode;
        state.screen = 'pick_member';
      } else if (state.currentMemberId && getMember(state.currentMemberId)) {
        state.screen = 'home';
      } else {
        state.screen = 'pick_member';
      }
    } else if (inviteCode) {
      state.joinForm.inviteCode = inviteCode;
      state.screen = 'join_flat';
    } else {
      state.screen = 'welcome';
    }
  }

  // --- Header & Bottom Nav ---
  function renderHeader(opts) {
    const { title, subtitle, backAction, rightHtml } = opts;
    return `
      <header class="app-header">
        <div class="header-left">
          ${backAction ? `<button type="button" class="icon-btn plain" data-action="${backAction}" aria-label="Go back">${ICONS.back}</button>` : ''}
          <div class="header-title-wrap">
            <h1 class="header-title">${esc(title)}</h1>
            ${subtitle ? `<p class="header-subtitle">${esc(subtitle)}</p>` : ''}
          </div>
        </div>
        ${rightHtml ? `<div class="header-right">${rightHtml}</div>` : ''}
      </header>
    `;
  }

  function renderBottomNav(activeTab) {
    const items = [
      { id: 'home', label: 'Home', icon: ICONS.home },
      { id: 'expenses', label: 'Expenses', icon: ICONS.expenses },
      { id: 'balances', label: 'Balances', icon: ICONS.balances },
      { id: 'settings', label: 'Settings', icon: ICONS.settings },
    ];
    return `
      <nav class="bottom-nav" aria-label="Main navigation">
        ${items
          .map(
            (item) => `
          <button type="button" class="nav-btn ${activeTab === item.id ? 'active' : ''}" data-action="nav" data-screen="${item.id}">
            ${item.icon}
            <span>${item.label}</span>
          </button>
        `
          )
          .join('')}
      </nav>
    `;
  }

  // --- Screen 1: Welcome / Start ---
  function renderWelcome() {
    return `
      <main class="screen" style="justify-content:center; padding-top:32px; padding-bottom:32px;">
        <div class="card" style="padding:28px 22px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:14px;">
          <div class="brand-mark" style="width:60px; height:60px; border-radius:16px;">${ICONS.home}</div>
          <div>
            <h1 class="title" style="font-size:28px; margin-bottom:6px;">FlatMate</h1>
            <p class="subtitle" style="font-size:15px; color:var(--accent); font-weight:600;">
              Shared expenses. Clear balances. Happier flatmates.
            </p>
          </div>
          <p class="muted" style="font-size:14px; max-width:340px;">
            Track rent, groceries, Wi-Fi, electricity, and food orders for 3–4 flatmates with exact rupee &amp; paise math.
          </p>
          <div class="stack-sm" style="width:100%; margin-top:6px;">
            <button type="button" class="btn btn-primary btn-block" data-action="go-create-flat">
              Create a Flat
            </button>
            <button type="button" class="btn btn-secondary btn-block" data-action="go-join-flat">
              Join an Existing Flat
            </button>
          </div>
        </div>
      </main>
    `;
  }

  // --- Screen 2A: Create Flat ---
  function renderCreateFlat() {
    const f = state.createForm;
    return `
      ${renderHeader({
        title: 'Create a Flat',
        subtitle: 'Set up your shared flat (3–4 members)',
        backAction: 'go-welcome',
      })}
      <main class="screen">
        <form id="create-flat-form" class="stack" novalidate>
          <div class="card stack">
            <div class="field">
              <label class="label" for="flat-name">Flat name</label>
              <input id="flat-name" class="input" type="text" placeholder="e.g. Indiranagar 3BHK" value="${esc(f.flatName)}" autocomplete="off" />
            </div>

            <div class="field">
              <label class="label" for="your-name">Your name (Flat Creator / Manager)</label>
              <input id="your-name" class="input" type="text" placeholder="e.g. Rahul" value="${esc(f.yourName)}" autocomplete="off" />
            </div>

            <div class="field">
              <div class="row-between">
                <label class="label">Flatmates (add 2–3)</label>
                ${f.flatmates.length < 3 ? `<button type="button" class="btn btn-ghost btn-xs" data-action="add-flatmate-field">+ Add flatmate</button>` : ''}
              </div>
              <div class="stack-sm">
                ${f.flatmates
                  .map(
                    (name, idx) => `
                  <div class="flatmate-row">
                    <input class="input" type="text" data-flatmate-idx="${idx}" placeholder="Flatmate ${idx + 2} name" value="${esc(name)}" autocomplete="off" />
                    ${f.flatmates.length > 1 ? `<button type="button" class="icon-btn" data-action="remove-flatmate-field" data-idx="${idx}" aria-label="Remove flatmate">${ICONS.close}</button>` : ''}
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            ${f.error ? `<div class="banner banner-owe">${ICONS.alert}<span>${esc(f.error)}</span></div>` : ''}

            <button type="submit" class="btn btn-primary btn-block">Create Flat &amp; Generate Invite</button>
          </div>
        </form>
      </main>
    `;
  }

  // --- Screen 2B: Join Flat ---
  function renderJoinFlat() {
    const jf = state.joinForm;
    return `
      ${renderHeader({
        title: 'Join an Existing Flat',
        subtitle: 'Enter the invitation code shared by your flatmate',
        backAction: 'go-welcome',
      })}
      <main class="screen">
        <form id="join-flat-form" class="card stack" novalidate>
          <div class="field">
            <label class="label" for="join-code">Invitation code</label>
            <input id="join-code" class="input" type="text" placeholder="e.g. IND402" value="${esc(jf.inviteCode)}" style="text-transform:uppercase; letter-spacing:1.5px; font-weight:700;" autocomplete="off" />
          </div>
          <div class="field">
            <label class="label" for="join-name">Your name</label>
            <input id="join-name" class="input" type="text" placeholder="e.g. Priya" value="${esc(jf.yourName)}" autocomplete="off" />
          </div>
          ${jf.error ? `<div class="banner banner-owe">${ICONS.alert}<span>${esc(jf.error)}</span></div>` : ''}
          <button type="submit" class="btn btn-primary btn-block">Join Flat</button>
          <p class="helper">Tip: Ask your flatmate for the 6-character code or invite link from their FlatMate Settings screen.</p>
        </form>
      </main>
    `;
  }

  // --- Screen 2C: Invite Share (right after Create Flat) ---
  function renderInviteShare() {
    const flat = state.db.flat;
    const link = S.buildInviteLink(flat);
    return `
      ${renderHeader({ title: 'Flat Created!', subtitle: flat ? flat.name : '' })}
      <main class="screen">
        <div class="banner banner-get">${ICONS.check}<span>Your flat <strong>${esc(flat.name)}</strong> is ready with ${state.db.members.length} members!</span></div>

        <div class="card stack">
          <div>
            <p class="label" style="margin-bottom:4px;">Invitation Code</p>
            <div class="invite-code">${esc(flat.invite_code)}</div>
          </div>
          <div>
            <p class="label" style="margin-bottom:6px;">Shareable Invite Link</p>
            <div class="invite-box">${esc(link)}</div>
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-secondary" data-action="copy-invite">${ICONS.copy} Copy link</button>
            <button type="button" class="btn btn-primary" data-action="share-invite">${ICONS.share} Share</button>
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-block" data-action="go-home">
          Go to Dashboard ${ICONS.chevronRight}
        </button>
      </main>
    `;
  }

  // --- Pick Member (when opening an invite link on same flat) ---
  function renderPickMember() {
    const flat = state.db.flat;
    return `
      <main class="screen" style="justify-content:center;">
        <div class="card stack" style="padding:24px 20px;">
          <div class="brand-row">
            <div class="brand-mark">${ICONS.home}</div>
            <div>
              <h1 class="title" style="font-size:20px;">${esc(flat.name)}</h1>
              <p class="subtitle">Tap your name to enter the flat</p>
            </div>
          </div>
          <div class="stack-sm">
            ${state.db.members
              .map(
                (m) => `
              <button type="button" class="pick-member-btn" data-action="pick-member" data-member-id="${esc(m.id)}">
                <span class="row-gap">
                  <span class="avatar ${avatarColorClass(m.id)}">${esc(initials(m.name))}</span>
                  <span style="font-size:16px; font-weight:600;">${esc(m.name)}</span>
                  ${isManager(m) ? '<span class="badge-manager">Manager</span>' : ''}
                </span>
                ${ICONS.chevronRight}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="divider"></div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="reset-flat">
            Clear local flat data &amp; create / join another flat
          </button>
        </div>
      </main>
    `;
  }

  // --- Screen 3: Main Dashboard (Home) ---
  function renderHome() {
    const { transfers, me, myStats, totalExpenses } = getDerived();
    const flat = state.db.flat;
    const recent = state.db.expenses
      .slice()
      .sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at))
      .slice(0, 5);

    const net = myStats.net;
    const netClass = net > 0 ? 'get' : net < 0 ? 'owe' : '';
    const netLabel = net > 0 ? 'To receive' : net < 0 ? 'You owe' : 'Settled';

    const quickPrompts = [
      'What are our total flat expenses?',
      'Who has the highest outstanding balance?',
      'How much have we spent on groceries this month?',
      'How much did I contribute this month?',
    ];

    return `
      ${renderHeader({
        title: flat.name,
        subtitle: `${state.db.members.length} members • Signed in as ${me ? me.name : ''}`,
        rightHtml: `
          <div class="row-gap">
            <button type="button" class="chip" data-action="open-ai-panel">${ICONS.sparkles} Ask AI</button>
            <button type="button" class="chip" data-action="reset-flat" title="Clear local flat data to create or join another flat">Switch Flat</button>
          </div>
        `,
      })}
      <main class="screen with-nav">
        <div class="summary-grid">
          <div class="summary-card total-card">
            <span class="summary-card-label">Total shared</span>
            <span class="summary-card-val">${M.formatPaise(totalExpenses)}</span>
          </div>
          <div class="summary-card contrib-card">
            <span class="summary-card-label">Your contribution</span>
            <span class="summary-card-val">${M.formatPaise(myStats.paid)}</span>
          </div>
          <div class="summary-card highlight">
            <span class="summary-card-label">Your balance (${netLabel})</span>
            <span class="summary-card-val ${netClass}">${net === 0 ? '₹0' : (net > 0 ? '+' : '−') + M.formatPaise(Math.abs(net))}</span>
          </div>
          <div class="summary-card pending-card">
            <span class="summary-card-label">Pending settlements</span>
            <span class="summary-card-val">${transfers.length}</span>
          </div>
        </div>

        <div class="quick-actions">
          <button type="button" class="quick-action-btn primary" data-action="open-add-expense">
            ${ICONS.plus}
            <span>Add Expense</span>
          </button>
          <button type="button" class="quick-action-btn qa-balances" data-action="nav" data-screen="balances">
            ${ICONS.balances}
            <span>View Balances</span>
          </button>
          <button type="button" class="quick-action-btn qa-expenses" data-action="nav" data-screen="expenses">
            ${ICONS.expenses}
            <span>Expense History</span>
          </button>
        </div>

        ${
          state.aiPanelOpen
            ? `
          <section class="ai-panel" aria-label="AI Financial Assistant">
            <div class="ai-header-row">
              <span class="ai-badge">${ICONS.sparkles} AI Financial Assistant</span>
              <button type="button" class="icon-btn plain" data-action="close-ai-panel" aria-label="Close AI Assistant">${ICONS.close}</button>
            </div>
            <div class="ai-prompts-strip">
              ${quickPrompts
                .map(
                  (q) => `<button type="button" class="ai-prompt-chip" data-action="ai-quick-prompt" data-prompt="${esc(q)}">${esc(q)}</button>`
                )
                .join('')}
            </div>
            ${
              state.aiMessages.length > 0
                ? `<div class="ai-messages">
                    ${state.aiMessages
                      .map((msg) => `<div class="ai-msg ${msg.role}">${esc(msg.text)}</div>`)
                      .join('')}
                  </div>`
                : `<p class="helper">Ask about balances, monthly spending, or contributions using your flat's saved data.</p>`
            }
            <form id="ai-assistant-form" class="row-gap">
              <input id="ai-question-input" class="input" type="text" placeholder="Ask a question about your flat..." value="${esc(state.aiInput)}" ${state.aiLoading ? 'disabled' : ''} />
              <button type="submit" class="btn btn-primary btn-sm" ${state.aiLoading ? 'disabled' : ''}>${state.aiLoading ? '...' : 'Ask'}</button>
            </form>
          </section>
        `
            : ''
        }

        <section class="stack-sm">
          <div class="section-head">
            <h2 class="section-title">Recent activity</h2>
            ${state.db.expenses.length > 5 ? `<button type="button" class="btn btn-ghost btn-xs" data-action="nav" data-screen="expenses">See all</button>` : ''}
          </div>
          ${
            recent.length === 0
              ? `
            <div class="empty-state">
              <p class="empty-title">No expenses yet</p>
              <p class="empty-sub">Tap <strong>Add Expense</strong> to record rent, groceries, Wi-Fi, or food bills.</p>
            </div>
          `
              : `
            <div class="card-list">
              ${recent
                .map((e) => {
                  const payerName = getMemberName(e.paid_by);
                  return `
                  <button type="button" class="tx-row" data-action="open-expense-detail" data-expense-id="${esc(e.id)}" style="width:100%; border:none; text-align:left; font-family:inherit;">
                    <div class="tx-icon ${categoryColorClass(e.category)}">${categoryIcon(e.category)}</div>
                    <div class="tx-body">
                      <div class="tx-title">${esc(e.description)}</div>
                      <div class="tx-meta">${esc(e.category)} • Paid by ${esc(payerName)} • ${esc(formatDateDisplay(e.date))}</div>
                    </div>
                    <div class="tx-amount">${M.formatPaise(e.amount)}</div>
                  </button>
                `;
                })
                .join('')}
            </div>
          `
          }
        </section>
      </main>
      ${renderBottomNav('home')}
    `;
  }

  // --- Screen 4: Add / Edit Expense ---
  function renderAddExpense() {
    const f = state.expenseForm;
    const totalPaise = M.rupeesToPaise(f.amountStr) || 0;
    const members = state.db.members;

    let splitPreviewHtml = '';
    if (f.split_method === 'equal') {
      const allIds = members.map((m) => m.id);
      const eq = M.splitEqual(totalPaise, allIds);
      splitPreviewHtml = `
        <div class="helper">Divided equally among all ${allIds.length} flatmates${totalPaise > 0 && eq[0] ? ` (${M.formatPaise(eq[0].amount)} each)` : ''}.</div>
        ${
          totalPaise > 0
            ? `<div class="stack-sm">
                ${eq
                  .map(
                    (s) => `<div class="summary-line"><span>${esc(getMemberName(s.member_id))}</span><span class="tabular"><strong>${M.formatPaise(s.amount)}</strong></span></div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;
    } else if (f.split_method === 'participants') {
      const selected = f.participant_ids;
      const eq = M.splitEqual(totalPaise, selected);
      splitPreviewHtml = `
        <div class="field">
          <span class="label">Select participating flatmates (${selected.length}/${members.length})</span>
          <div class="pill-wrap">
            ${members
              .map((m) => {
                const active = selected.includes(m.id);
                return `<button type="button" class="pill ${active ? 'active' : ''}" data-action="toggle-participant" data-member-id="${esc(m.id)}">${active ? '✓ ' : ''}${esc(m.name)}</button>`;
              })
              .join('')}
          </div>
        </div>
        ${
          totalPaise > 0 && selected.length > 0
            ? `<div class="stack-sm">
                ${eq
                  .map(
                    (s) => `<div class="summary-line"><span>${esc(getMemberName(s.member_id))}</span><span class="tabular"><strong>${M.formatPaise(s.amount)}</strong></span></div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;
    } else if (f.split_method === 'custom') {
      const isPercent = f.custom_mode === 'percent';
      let validationBanner = '';
      if (isPercent) {
        const entries = members.map((m) => ({ member_id: m.id, percentage: Number(f.customPercents[m.id] || 0) }));
        const sumPct = Math.round(entries.reduce((s, e) => s + e.percentage, 0) * 100) / 100;
        const ok = Math.abs(sumPct - 100) <= 0.01;
        validationBanner = `<div class="banner ${ok ? 'banner-get' : 'banner-warn'}">${ok ? ICONS.check : ICONS.alert}<span>Total allocated: <strong>${sumPct}%</strong> of 100%</span></div>`;
      } else {
        const sumPaise = members.reduce((s, m) => s + (M.rupeesToPaise(f.customAmounts[m.id]) || 0), 0);
        const diff = totalPaise - sumPaise;
        const ok = totalPaise > 0 && diff === 0;
        validationBanner = `<div class="banner ${ok ? 'banner-get' : 'banner-warn'}">${ok ? ICONS.check : ICONS.alert}<span>Allocated ${M.formatPaise(sumPaise)} of ${M.formatPaise(totalPaise)}${diff !== 0 ? ` (${diff > 0 ? M.formatPaise(diff) + ' left' : M.formatPaise(Math.abs(diff)) + ' over'})` : ''}</span></div>`;
      }

      splitPreviewHtml = `
        <div class="seg" style="margin-bottom:4px;">
          <button type="button" class="seg-btn ${!isPercent ? 'active' : ''}" data-action="set-custom-mode" data-mode="amount">Amounts (₹)</button>
          <button type="button" class="seg-btn ${isPercent ? 'active' : ''}" data-action="set-custom-mode" data-mode="percent">Percentages (%)</button>
        </div>
        <div class="stack-sm">
          ${members
            .map((m) => {
              const val = isPercent ? f.customPercents[m.id] || '' : f.customAmounts[m.id] || '';
              return `
                <div class="custom-split-row">
                  <span class="row-gap">
                    <span class="avatar sm ${avatarColorClass(m.id)}">${esc(initials(m.name))}</span>
                    <span style="font-weight:600; font-size:14px;">${esc(m.name)}</span>
                  </span>
                  <div class="row-gap" style="width:130px;">
                    <input class="input input-sm tabular" type="number" step="0.01" min="0" data-custom-member="${esc(m.id)}" placeholder="0" value="${esc(val)}" />
                    <span class="muted" style="font-weight:700; width:18px;">${isPercent ? '%' : '₹'}</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
        ${validationBanner}
      `;
    }

    return `
      ${renderHeader({
        title: f.editingId ? 'Edit Expense' : 'Add Expense',
        subtitle: state.db.flat.name,
        backAction: 'cancel-expense',
        rightHtml: !f.editingId
          ? `<button type="button" class="chip" data-action="open-scan-receipt">${ICONS.camera} Scan Receipt</button>`
          : '',
      })}
      <main class="screen">
        <form id="expense-form" class="stack" novalidate>
          <div class="card stack">
            <div class="amount-box">
              <span class="amount-rupee">₹</span>
              <input id="exp-amount" class="amount-input" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0" value="${esc(f.amountStr)}" />
            </div>

            <div class="field">
              <label class="label" for="exp-desc">Description</label>
              <input id="exp-desc" class="input" type="text" placeholder="e.g. Blinkit groceries, BESCOM bill" value="${esc(f.description)}" />
            </div>

            <div class="field">
              <span class="label">Category</span>
              <div class="cat-grid">
                ${S.CATEGORIES.map(
                  (c) => `
                  <button type="button" class="cat-chip ${f.category === c.id ? 'active' : ''}" data-action="set-category" data-category="${esc(c.id)}">
                    ${ICONS[c.icon] || ICONS.tag}
                    <span>${esc(c.label)}</span>
                  </button>
                `
                ).join('')}
              </div>
            </div>

            <div class="grid-2">
              <div class="field">
                <label class="label" for="exp-date">Date</label>
                <input id="exp-date" class="input" type="date" value="${esc(f.date)}" />
              </div>
              <div class="field">
                <label class="label" for="exp-payer">Paid by</label>
                <select id="exp-payer" class="input">
                  ${members
                    .map(
                      (m) => `<option value="${esc(m.id)}" ${f.paid_by === m.id ? 'selected' : ''}>${esc(m.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="card stack">
            <span class="label">Split method</span>
            <div class="seg">
              <button type="button" class="seg-btn ${f.split_method === 'equal' ? 'active' : ''}" data-action="set-split-method" data-method="equal">Equal</button>
              <button type="button" class="seg-btn ${f.split_method === 'participants' ? 'active' : ''}" data-action="set-split-method" data-method="participants">Participants</button>
              <button type="button" class="seg-btn ${f.split_method === 'custom' ? 'active' : ''}" data-action="set-split-method" data-method="custom">Custom</button>
            </div>
            ${splitPreviewHtml}
          </div>

          ${f.error ? `<div class="banner banner-owe">${ICONS.alert}<span>${esc(f.error)}</span></div>` : ''}

          <button type="submit" class="btn btn-primary btn-block">${f.editingId ? 'Save Changes' : 'Save Expense'}</button>
        </form>
      </main>
    `;
  }

  // --- AI Feature 1: Scan Receipt Screen ---
  function renderScanReceipt() {
    const d = state.scanDraft;
    const members = state.db.members;

    if (d.phase === 'upload' || d.phase === 'scanning' || d.phase === 'error') {
      return `
        ${renderHeader({
          title: 'Scan Receipt',
          subtitle: 'AI extracts details for your review',
          backAction: 'open-add-expense',
        })}
        <main class="screen">
          <div class="card stack">
            <label class="upload-drop" for="receipt-file-input">
              ${ICONS.camera}
              <strong>${d.phase === 'scanning' ? 'Reading receipt...' : 'Upload receipt photo'}</strong>
              <span class="helper">JPG, PNG, or WebP • Photo is never saved</span>
              <input id="receipt-file-input" type="file" accept="image/*" class="sr-only" ${d.phase === 'scanning' ? 'disabled' : ''} />
            </label>

            ${d.error ? `<div class="banner banner-warn">${ICONS.alert}<span>${esc(d.error)}</span></div>` : ''}

            <div class="divider"></div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-paste-box">
              ${d.showPasteBox ? 'Hide paste text' : 'Or paste receipt text'}
            </button>
            ${
              d.showPasteBox
                ? `
              <div class="stack-sm">
                <textarea id="receipt-paste-input" class="textarea" rows="5" placeholder="Paste receipt lines here...">${esc(d.pasteText)}</textarea>
                <button type="button" class="btn btn-secondary btn-sm" data-action="parse-pasted-receipt">Parse Receipt Text</button>
              </div>
            `
                : ''
            }
          </div>
        </main>
      `;
    }

    // Review phase -> populates Add Expense!
    return `
      ${renderHeader({
        title: 'Review Extracted Receipt',
        subtitle: 'Edit anything before applying to Add Expense',
        backAction: 'reset-scan',
      })}
      <main class="screen">
        <div class="card stack">
          <div class="field">
            <label class="label" for="scan-store">Merchant / Description</label>
            <input id="scan-store" class="input" type="text" value="${esc(d.store)}" />
          </div>
          <div class="grid-2">
            <div class="field">
              <label class="label" for="scan-total">Total (₹)</label>
              <input id="scan-total" class="input" type="number" step="0.01" value="${esc(d.totalStr)}" />
            </div>
            <div class="field">
              <label class="label" for="scan-date">Date</label>
              <input id="scan-date" class="input" type="date" value="${esc(d.date)}" />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label class="label" for="scan-category">Category</label>
              <select id="scan-category" class="input">
                ${S.CATEGORIES.map((c) => `<option value="${esc(c.id)}" ${d.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="label" for="scan-payer">Paid by</label>
              <select id="scan-payer" class="input">
                ${members.map((m) => `<option value="${esc(m.id)}" ${d.paid_by === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          ${
            d.items.length > 0
              ? `
            <div class="stack-sm">
              <span class="label">Extracted items (${d.items.length})</span>
              ${d.items
                .map(
                  (it) => `
                <div class="summary-line">
                  <span>${esc(it.name)}</span>
                  <span class="tabular">${M.formatPaise(it.price)}</span>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>

        <button type="button" class="btn btn-primary btn-block" data-action="apply-scan-to-form">
          Apply to Add Expense Form
        </button>
      </main>
    `;
  }

  // --- Screen 5: Balances and Settlements ---
  function renderBalances() {
    const { stats, transfers, me, myStats } = getDerived();
    const net = myStats.net;
    const toReceive = net > 0 ? net : 0;
    const toPay = net < 0 ? Math.abs(net) : 0;
    const payments = state.db.payments
      .slice()
      .sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at));

    return `
      ${renderHeader({
        title: 'Balances & Settlements',
        subtitle: state.db.flat.name,
      })}
      <main class="screen with-nav">
        <div class="summary-grid" style="grid-template-columns: repeat(2, 1fr);">
          <div class="summary-card">
            <span class="summary-card-label">Amount to receive</span>
            <span class="summary-card-val get">${M.formatPaise(toReceive)}</span>
          </div>
          <div class="summary-card">
            <span class="summary-card-label">Amount to pay</span>
            <span class="summary-card-val owe">${M.formatPaise(toPay)}</span>
          </div>
        </div>

        <section class="stack-sm">
          <div class="section-head">
            <h2 class="section-title">Pending settlements</h2>
            <span class="muted" style="font-size:13px;">${transfers.length} pending</span>
          </div>
          ${
            transfers.length === 0
              ? `
            <div class="empty-state">
              <p class="empty-title">All settled up!</p>
              <p class="empty-sub">Nobody owes anything right now.</p>
            </div>
          `
              : `
            <div class="stack-sm">
              ${transfers
                .map((t) => {
                  const fromName = getMemberName(t.from_member_id);
                  const toName = getMemberName(t.to_member_id);
                  return `
                  <div class="transfer-card">
                    <div class="transfer-top">
                      <div>
                        <div style="font-weight:700; font-size:15px;">${esc(fromName)} owes ${esc(toName)}</div>
                        <div class="helper">Suggested minimal settlement</div>
                      </div>
                      <div class="transfer-amt">${M.formatPaise(t.amount)}</div>
                    </div>
                    <div class="grid-2">
                      <button type="button" class="btn btn-primary btn-sm" data-action="mark-settled" data-from="${esc(t.from_member_id)}" data-to="${esc(t.to_member_id)}" data-amount="${t.amount}">
                        ${ICONS.check} Mark Settled
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" data-action="open-reminder" data-member-id="${esc(t.from_member_id)}" data-amount="${t.amount}">
                        ${ICONS.whatsapp} Remind
                      </button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          `
          }
        </section>

        <section class="stack-sm">
          <h2 class="section-title">Member balances</h2>
          <div class="card stack-sm">
            ${state.db.members
              .map((m) => {
                const s = stats[m.id];
                const cls = s.net > 0 ? 'get' : s.net < 0 ? 'owe' : 'muted';
                const txt = s.net > 0 ? `Gets ${M.formatPaise(s.net)}` : s.net < 0 ? `Owes ${M.formatPaise(Math.abs(s.net))}` : 'Settled';
                return `
                <div class="summary-line">
                  <span class="row-gap">
                    <span class="avatar sm ${avatarColorClass(m.id)}">${esc(initials(m.name))}</span>
                    <span style="font-weight:600;">${esc(m.name)}${me && me.id === m.id ? ' (You)' : ''}</span>
                  </span>
                  <span class="tabular ${cls}" style="font-weight:700;">${txt}</span>
                </div>
              `;
              })
              .join('')}
          </div>
        </section>

        <section class="stack-sm">
          <h2 class="section-title">Settlement history</h2>
          ${
            payments.length === 0
              ? `<p class="helper">No recorded settlements yet.</p>`
              : `
            <div class="card-list">
              ${payments
                .map((p) => {
                  const isPaid = p.status === 'paid';
                  return `
                  <div class="tx-row">
                    <div class="tx-icon" style="background:${isPaid ? 'var(--get-bg)' : 'var(--warn-bg)'}; color:${isPaid ? 'var(--get)' : 'var(--warn)'};">
                      ${isPaid ? ICONS.check : ICONS.alert}
                    </div>
                    <div class="tx-body">
                      <div class="tx-title">${esc(getMemberName(p.from_member_id))} paid ${esc(getMemberName(p.to_member_id))}</div>
                      <div class="tx-meta">${esc(formatDateDisplay(p.date))} • ${isPaid ? 'Settled' : 'Disputed'}</div>
                    </div>
                    <div class="row-gap">
                      <span class="tx-amount">${M.formatPaise(p.amount)}</span>
                      <button type="button" class="btn btn-ghost btn-xs" data-action="toggle-payment-status" data-payment-id="${esc(p.id)}">
                        ${isPaid ? 'Undo' : 'Confirm'}
                      </button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          `
          }
        </section>
      </main>
      ${renderBottomNav('balances')}
    `;
  }

  // --- Screen 6: Expense History (Expenses Tab) ---
  function renderExpenses() {
    const monthsSet = new Set();
    for (const e of state.db.expenses) {
      if (e.date && e.date.length >= 7) monthsSet.add(e.date.slice(0, 7));
    }
    const months = Array.from(monthsSet).sort().reverse();

    const filtered = state.db.expenses
      .filter((e) => {
        if (state.filters.category !== 'all' && e.category !== state.filters.category) return false;
        if (state.filters.dateMonth !== 'all' && !(e.date || '').startsWith(state.filters.dateMonth)) return false;
        if (state.filters.memberId !== 'all') {
          const shares = state.db.shares.filter((s) => s.expense_id === e.id);
          const involved = e.paid_by === state.filters.memberId || shares.some((s) => s.member_id === state.filters.memberId);
          if (!involved) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at));

    const totalFiltered = filtered.reduce((sum, e) => sum + e.amount, 0);

    return `
      ${renderHeader({
        title: 'Expense History',
        subtitle: `${filtered.length} expense${filtered.length === 1 ? '' : 's'} • ${M.formatPaise(totalFiltered)}`,
        rightHtml: `<button type="button" class="btn btn-primary btn-xs" data-action="open-add-expense">${ICONS.plus} Add</button>`,
      })}
      <main class="screen with-nav">
        <div class="filter-grid">
          <select id="filter-category" class="select-sm" aria-label="Filter by category">
            <option value="all" ${state.filters.category === 'all' ? 'selected' : ''}>All categories</option>
            ${S.CATEGORIES.map((c) => `<option value="${esc(c.id)}" ${state.filters.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
          </select>
          <select id="filter-member" class="select-sm" aria-label="Filter by flatmate">
            <option value="all" ${state.filters.memberId === 'all' ? 'selected' : ''}>All flatmates</option>
            ${state.db.members.map((m) => `<option value="${esc(m.id)}" ${state.filters.memberId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
          </select>
          <select id="filter-month" class="select-sm" aria-label="Filter by date">
            <option value="all" ${state.filters.dateMonth === 'all' ? 'selected' : ''}>All dates</option>
            ${months.map((ym) => `<option value="${esc(ym)}" ${state.filters.dateMonth === ym ? 'selected' : ''}>${esc(formatMonthLabel(ym))}</option>`).join('')}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <p class="empty-title">No matching expenses</p>
            <p class="empty-sub">Try clearing a filter or tap Add to record a new expense.</p>
          </div>
        `
            : `
          <div class="card-list">
            ${filtered
              .map(
                (e) => `
              <button type="button" class="tx-row" data-action="open-expense-detail" data-expense-id="${esc(e.id)}" style="width:100%; border:none; text-align:left; font-family:inherit;">
                <div class="tx-icon ${categoryColorClass(e.category)}">${categoryIcon(e.category)}</div>
                <div class="tx-body">
                  <div class="tx-title">${esc(e.description)}</div>
                  <div class="tx-meta">${esc(e.category)} • Paid by ${esc(getMemberName(e.paid_by))} • ${esc(formatDateDisplay(e.date))}</div>
                </div>
                <div class="tx-amount">${M.formatPaise(e.amount)}</div>
              </button>
            `
              )
              .join('')}
          </div>
        `
        }
      </main>
      ${renderBottomNav('expenses')}
    `;
  }

  // --- Settings Tab ---
  function renderSettings() {
    const flat = state.db.flat;
    const me = getMe();
    const link = S.buildInviteLink(flat);

    return `
      ${renderHeader({
        title: 'Flat Settings',
        subtitle: flat.name,
      })}
      <main class="screen with-nav">
        <section class="card stack-sm">
          <div class="section-head">
            <h2 class="section-title">Members (${state.db.members.length}/4)</h2>
            <span class="helper">Active: <strong>${esc(me ? me.name : '')}</strong></span>
          </div>
          <div class="stack-sm">
            ${state.db.members
              .map(
                (m) => `
              <div class="summary-line" style="padding:6px 0;">
                <span class="row-gap">
                  <span class="avatar sm ${avatarColorClass(m.id)}">${esc(initials(m.name))}</span>
                  <span style="font-weight:600;">${esc(m.name)}</span>
                  ${isManager(m) ? '<span class="badge-manager">Flat Manager</span>' : ''}
                </span>
                ${
                  me && me.id === m.id
                    ? '<span class="helper" style="color:var(--primary); font-weight:700;">You</span>'
                    : `<button type="button" class="btn btn-ghost btn-xs" data-action="switch-member" data-member-id="${esc(m.id)}">Switch to</button>`
                }
              </div>
            `
              )
              .join('')}
          </div>
          ${
            state.db.members.length < 4
              ? `
            <form id="add-member-form" class="row-gap" style="margin-top:6px;">
              <input id="new-member-name" class="input" type="text" placeholder="Add flatmate name" value="${esc(state.addMemberName)}" />
              <button type="submit" class="btn btn-secondary btn-sm">Add</button>
            </form>
            ${state.addMemberError ? `<p class="helper" style="color:var(--owe);">${esc(state.addMemberError)}</p>` : ''}
          `
              : ''
          }
        </section>

        <section class="card stack-sm">
          <h2 class="section-title">Invitation Code &amp; Link</h2>
          <div class="invite-code">${esc(flat.invite_code)}</div>
          <div class="invite-box">${esc(link)}</div>
          <div class="grid-2">
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-invite">${ICONS.copy} Copy link</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="share-invite">${ICONS.share} Share</button>
          </div>
        </section>

        <section class="card stack-sm">
          <h2 class="section-title">AI Capabilities Status</h2>
          <p class="helper">
            ${
              state.aiStatus.checked
                ? state.aiStatus.configured
                  ? `Connected (${esc(state.aiStatus.provider)}) — Receipt scanning, AI Assistant, and Smart Reminders are active.`
                  : 'Not configured — Core bill splitting works 100% offline. Set GEMINI_API_KEY or OPENAI_API_KEY on the server to enable AI features.'
                : 'Checking server AI status...'
            }
          </p>
        </section>

        <section class="card stack-sm">
          <h2 class="section-title">Clear Local Flat Data</h2>
          <p class="helper">Clear local flat data on this browser to create or join another flat.</p>
          <button type="button" class="btn btn-danger btn-sm" data-action="reset-flat">Clear Local Flat Data &amp; Start Over</button>
        </section>
      </main>
      ${renderBottomNav('settings')}
    `;
  }

  // --- Modals (Expense Detail & Screen 7 Payment Reminder) ---
  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!state.modal) {
      root.innerHTML = '';
      return;
    }

    if (state.modal.type === 'expense_detail') {
      const exp = state.db.expenses.find((e) => e.id === state.modal.expenseId);
      if (!exp) {
        state.modal = null;
        root.innerHTML = '';
        return;
      }
      const shares = state.db.shares.filter((s) => s.expense_id === exp.id);
      const isConfirming = state.confirmDeleteExpenseId === exp.id;
      root.innerHTML = `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-sheet">
            <div class="modal-head">
              <h2 class="modal-title">${esc(exp.description)}</h2>
              <button type="button" class="icon-btn plain" data-action="close-modal">${ICONS.close}</button>
            </div>
            <div class="row-between">
              <span class="badge-manager">${esc(exp.category)}</span>
              <span class="tabular" style="font-size:22px; font-weight:700;">${M.formatPaise(exp.amount)}</span>
            </div>
            <div class="helper">Paid by <strong>${esc(getMemberName(exp.paid_by))}</strong> on ${esc(formatDateDisplay(exp.date))}</div>
            <div class="divider"></div>
            <div class="stack-sm">
              <span class="label">Participant shares</span>
              ${shares
                .map(
                  (s) => `
                <div class="summary-line">
                  <span>${esc(getMemberName(s.member_id))}${s.percentage ? ` (${s.percentage}%)` : ''}</span>
                  <span class="tabular"><strong>${M.formatPaise(s.amount)}</strong></span>
                </div>
              `
                )
                .join('')}
            </div>
            <div class="grid-2" style="margin-top:6px;">
              <button type="button" class="btn btn-secondary" data-action="edit-expense" data-expense-id="${esc(exp.id)}">${ICONS.edit} Edit</button>
              ${
                isConfirming
                  ? `<button type="button" class="btn btn-danger" data-action="confirm-delete-expense" data-expense-id="${esc(exp.id)}">${ICONS.trash} Confirm Delete</button>`
                  : `<button type="button" class="btn btn-danger" data-action="ask-delete-expense" data-expense-id="${esc(exp.id)}">${ICONS.trash} Delete</button>`
              }
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (state.modal.type === 'reminder') {
      const m = state.modal;
      root.innerHTML = `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-sheet">
            <div class="modal-head">
              <h2 class="modal-title">Payment Reminder</h2>
              <button type="button" class="icon-btn plain" data-action="close-modal">${ICONS.close}</button>
            </div>
            <p class="helper">For <strong>${esc(m.memberName)}</strong> • Pending: <strong>${esc(m.amountFormatted)}</strong></p>

            <div class="field">
              <span class="label">Tone</span>
              <div class="tone-pills">
                ${['friendly', 'polite', 'casual']
                  .map(
                    (t) => `<button type="button" class="tone-pill ${m.tone === t ? 'active' : ''}" data-action="set-reminder-tone" data-tone="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <button type="button" class="btn btn-secondary btn-sm" data-action="generate-ai-reminder" ${m.loading ? 'disabled' : ''}>
              ${ICONS.sparkles} ${m.loading ? 'Generating with AI...' : 'Generate with AI'}
            </button>
            ${m.aiError ? `<div class="banner banner-warn">${ICONS.alert}<span>${esc(m.aiError)}</span></div>` : ''}

            <textarea id="reminder-textarea" class="textarea" rows="4">${esc(m.message)}</textarea>

            <div class="grid-2">
              <button type="button" class="btn btn-secondary" data-action="copy-reminder">${ICONS.copy} Copy</button>
              <button type="button" class="btn btn-primary" data-action="whatsapp-reminder">${ICONS.whatsapp} WhatsApp</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    root.innerHTML = '';
  }

  function renderToast() {
    const root = document.getElementById('toast-root');
    if (!state.toast) {
      root.innerHTML = '';
      return;
    }
    const noNav = !['home', 'expenses', 'balances', 'settings'].includes(state.screen);
    root.innerHTML = `
      <div class="toast ${noNav ? 'no-nav' : ''}" role="status" aria-live="polite">
        <span>${esc(state.toast.message)}</span>
        ${state.toast.actionLabel ? `<button type="button" class="toast-action" data-action="toast-action">${esc(state.toast.actionLabel)}</button>` : ''}
      </div>
    `;
  }

  function render() {
    const app = document.getElementById('app');
    let html = '';
    switch (state.screen) {
      case 'welcome':
        html = renderWelcome();
        break;
      case 'create_flat':
        html = renderCreateFlat();
        break;
      case 'join_flat':
        html = renderJoinFlat();
        break;
      case 'invite_share':
        html = renderInviteShare();
        break;
      case 'pick_member':
        html = renderPickMember();
        break;
      case 'home':
        html = renderHome();
        break;
      case 'add_expense':
        html = renderAddExpense();
        break;
      case 'scan_receipt':
        html = renderScanReceipt();
        break;
      case 'balances':
        html = renderBalances();
        break;
      case 'expenses':
        html = renderExpenses();
        break;
      case 'settings':
        html = renderSettings();
        break;
      default:
        html = renderWelcome();
    }
    app.innerHTML = html;
    renderModal();
    renderToast();
    bindDynamicEvents();
  }

  // --- Event Binding ---
  function bindDynamicEvents() {
    const createForm = document.getElementById('create-flat-form');
    if (createForm) {
      createForm.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          const res = S.createFlat(state.createForm.flatName, state.createForm.yourName, state.createForm.flatmates);
          state.db = res.db;
          state.currentMemberId = res.currentMemberId;
          state.createForm.error = '';
          state.screen = 'invite_share';
          render();
          showToast(`Flat "${res.flat.name}" created!`);
        } catch (err) {
          state.createForm.error = err.message;
          render();
        }
      });
    }

    const joinForm = document.getElementById('join-flat-form');
    if (joinForm) {
      joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          const res = S.joinFlat(state.joinForm.inviteCode, state.joinForm.yourName);
          state.db = res.db;
          state.currentMemberId = res.currentMemberId;
          state.joinForm.error = '';
          S.clearInviteFromURL();
          state.screen = 'home';
          render();
          showToast(`Joined "${res.flat.name}" as ${res.member.name}!`);
        } catch (err) {
          state.joinForm.error = err.message;
          render();
        }
      });
    }

    const expenseForm = document.getElementById('expense-form');
    if (expenseForm) {
      expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveExpenseForm();
      });
    }

    const aiForm = document.getElementById('ai-assistant-form');
    if (aiForm) {
      aiForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitAIQuestion();
      });
    }

    const addMemberForm = document.getElementById('add-member-form');
    if (addMemberForm) {
      addMemberForm.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          const res = S.addMember(state.addMemberName);
          state.db = res.db;
          state.addMemberName = '';
          state.addMemberError = '';
          render();
          showToast(`Added ${res.member.name} to the flat.`);
        } catch (err) {
          state.addMemberError = err.message;
          render();
        }
      });
    }

    const receiptInput = document.getElementById('receipt-file-input');
    if (receiptInput) {
      receiptInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        state.scanDraft.phase = 'scanning';
        state.scanDraft.error = '';
        render();
        try {
          const result = await AI.scanReceiptPhoto(file);
          if (!result.ok) {
            state.scanDraft.phase = 'error';
            state.scanDraft.error = result.error;
            render();
            return;
          }
          const attached = AI.attachSuggestions(result.result, state.db);
          state.scanDraft.phase = 'review';
          state.scanDraft.store = attached.store || '';
          state.scanDraft.category = S.normalizeCategory(attached.category);
          state.scanDraft.date = attached.date || S.todayISO();
          state.scanDraft.totalStr = attached.totalPaise ? M.paiseToInput(attached.totalPaise) : '';
          state.scanDraft.items = attached.items || [];
          S.logAIActivity('receipt_scan', null);
          state.db = S.loadDB();
          render();
        } catch (err) {
          state.scanDraft.phase = 'error';
          state.scanDraft.error = err.message || 'Could not read receipt. Please try again.';
          render();
        }
      });
    }

    const filterCat = document.getElementById('filter-category');
    if (filterCat) filterCat.addEventListener('change', (e) => { state.filters.category = e.target.value; render(); });
    const filterMem = document.getElementById('filter-member');
    if (filterMem) filterMem.addEventListener('change', (e) => { state.filters.memberId = e.target.value; render(); });
    const filterMon = document.getElementById('filter-month');
    if (filterMon) filterMon.addEventListener('change', (e) => { state.filters.dateMonth = e.target.value; render(); });
  }

  function saveExpenseForm() {
    const f = state.expenseForm;
    const totalPaise = M.rupeesToPaise(f.amountStr);
    if (!totalPaise || totalPaise <= 0) {
      f.error = 'Please enter a valid amount greater than ₹0.';
      render();
      return;
    }

    const members = state.db.members;
    let shares = [];
    let splitType = 'equal';

    if (f.split_method === 'equal') {
      shares = M.splitEqual(totalPaise, members.map((m) => m.id));
      splitType = 'equal';
    } else if (f.split_method === 'participants') {
      if (f.participant_ids.length === 0) {
        f.error = 'Select at least one participating flatmate.';
        render();
        return;
      }
      shares = M.splitEqual(totalPaise, f.participant_ids);
      splitType = 'participants';
    } else if (f.split_method === 'custom') {
      if (f.custom_mode === 'percent') {
        const entries = members.map((m) => ({
          member_id: m.id,
          percentage: Number(f.customPercents[m.id] || 0),
        }));
        const res = M.splitByPercentage(totalPaise, entries);
        if (!res.valid) {
          f.error = res.error;
          render();
          return;
        }
        shares = res.shares.filter((s) => s.amount > 0 || s.percentage > 0);
        splitType = 'custom_percent';
      } else {
        const entries = members.map((m) => ({
          member_id: m.id,
          amount: M.rupeesToPaise(f.customAmounts[m.id]) || 0,
        }));
        const res = M.validateCustomAmounts(totalPaise, entries);
        if (!res.valid) {
          f.error = res.error;
          render();
          return;
        }
        shares = res.shares.filter((s) => s.amount > 0);
        splitType = 'custom_amount';
      }
    }

    try {
      const payload = {
        description: f.description,
        category: f.category,
        amount: totalPaise,
        date: f.date,
        paid_by: f.paid_by,
        split_type: splitType,
        shares,
        items: f.items,
      };
      if (f.editingId) {
        state.db = S.updateExpense(f.editingId, payload).db;
        showToast('Expense updated!');
      } else {
        state.db = S.addExpense(payload).db;
        showToast('Expense saved & balances updated!');
      }
      state.screen = f.returnTo || 'home';
      state.expenseForm = null;
      render();
    } catch (err) {
      f.error = err.message;
      render();
    }
  }

  async function submitAIQuestion(overridePrompt) {
    const q = (overridePrompt !== undefined ? overridePrompt : state.aiInput).trim();
    if (!q || state.aiLoading) return;
    state.aiInput = '';
    state.aiMessages.push({ role: 'user', text: q });
    state.aiLoading = true;
    render();

    try {
      const answer = await AIAPI.askAssistant(q, state.db, state.currentMemberId);
      state.aiMessages.push({ role: 'assistant', text: answer });
      S.logAIActivity('ai_assistant', null);
      state.db = S.loadDB();
    } catch (err) {
      state.aiMessages.push({ role: 'error', text: err.message });
    } finally {
      state.aiLoading = false;
      render();
    }
  }

  // --- Global Input & Click Delegation ---
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'flat-name') state.createForm.flatName = t.value;
    else if (t.id === 'your-name') state.createForm.yourName = t.value;
    else if (t.dataset.flatmateIdx !== undefined) state.createForm.flatmates[Number(t.dataset.flatmateIdx)] = t.value;
    else if (t.id === 'join-code') state.joinForm.inviteCode = t.value.toUpperCase();
    else if (t.id === 'join-name') state.joinForm.yourName = t.value;
    else if (t.id === 'new-member-name') state.addMemberName = t.value;
    else if (t.id === 'ai-question-input') state.aiInput = t.value;
    else if (t.id === 'receipt-paste-input' && state.scanDraft) state.scanDraft.pasteText = t.value;
    else if (t.id === 'scan-store' && state.scanDraft) state.scanDraft.store = t.value;
    else if (t.id === 'scan-total' && state.scanDraft) state.scanDraft.totalStr = t.value;
    else if (t.id === 'scan-date' && state.scanDraft) state.scanDraft.date = t.value;
    else if (t.id === 'reminder-textarea' && state.modal && state.modal.type === 'reminder') state.modal.message = t.value;
    else if (state.expenseForm) {
      if (t.id === 'exp-amount') {
        state.expenseForm.amountStr = t.value;
        state.expenseForm.error = '';
      } else if (t.id === 'exp-desc') state.expenseForm.description = t.value;
      else if (t.id === 'exp-date') state.expenseForm.date = t.value;
      else if (t.id === 'exp-payer') state.expenseForm.paid_by = t.value;
      else if (t.dataset.customMember) {
        const mid = t.dataset.customMember;
        if (state.expenseForm.custom_mode === 'percent') state.expenseForm.customPercents[mid] = t.value;
        else state.expenseForm.customAmounts[mid] = t.value;
        state.expenseForm.error = '';
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'exp-payer' && state.expenseForm) state.expenseForm.paid_by = t.value;
    if (t.id === 'scan-category' && state.scanDraft) state.scanDraft.category = t.value;
    if (t.id === 'scan-payer' && state.scanDraft) state.scanDraft.paid_by = t.value;
  });

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'go-welcome') { state.screen = 'welcome'; render(); }
    else if (action === 'go-create-flat') { state.screen = 'create_flat'; render(); }
    else if (action === 'go-join-flat') { state.screen = 'join_flat'; render(); }
    else if (action === 'go-home') { state.screen = 'home'; render(); }
    else if (action === 'nav') { state.screen = btn.dataset.screen; render(); }
    else if (action === 'add-flatmate-field') {
      if (state.createForm.flatmates.length < 3) state.createForm.flatmates.push('');
      render();
    } else if (action === 'remove-flatmate-field') {
      state.createForm.flatmates.splice(Number(btn.dataset.idx), 1);
      render();
    } else if (action === 'pick-member') {
      S.setCurrentMemberId(btn.dataset.memberId);
      state.currentMemberId = btn.dataset.memberId;
      S.clearInviteFromURL();
      state.screen = 'home';
      render();
    } else if (action === 'switch-member') {
      S.setCurrentMemberId(btn.dataset.memberId);
      state.currentMemberId = btn.dataset.memberId;
      render();
      showToast(`Switched to ${getMemberName(btn.dataset.memberId)}`);
    } else if (action === 'copy-invite') {
      const link = S.buildInviteLink(state.db.flat);
      try { await navigator.clipboard.writeText(link); showToast('Invite link copied!'); } catch { showToast(`Invite code: ${state.db.flat.invite_code}`); }
    } else if (action === 'share-invite') {
      const link = S.buildInviteLink(state.db.flat);
      if (navigator.share) {
        try { await navigator.share({ title: `Join ${state.db.flat.name} on FlatMate`, text: `Join our flat on FlatMate! Code: ${state.db.flat.invite_code}`, url: link }); } catch {}
      } else {
        try { await navigator.clipboard.writeText(link); showToast('Invite link copied!'); } catch {}
      }
    } else if (action === 'open-ai-panel') {
      state.aiPanelOpen = true;
      render();
    } else if (action === 'close-ai-panel') {
      state.aiPanelOpen = false;
      render();
    } else if (action === 'ai-quick-prompt') {
      submitAIQuestion(btn.dataset.prompt);
    } else if (action === 'open-add-expense') {
      resetExpenseForm(null);
      state.screen = 'add_expense';
      render();
    } else if (action === 'cancel-expense') {
      state.screen = state.expenseForm ? state.expenseForm.returnTo : 'home';
      state.expenseForm = null;
      render();
    } else if (action === 'set-category' && state.expenseForm) {
      state.expenseForm.category = btn.dataset.category;
      render();
    } else if (action === 'set-split-method' && state.expenseForm) {
      state.expenseForm.split_method = btn.dataset.method;
      state.expenseForm.error = '';
      render();
    } else if (action === 'set-custom-mode' && state.expenseForm) {
      state.expenseForm.custom_mode = btn.dataset.mode;
      state.expenseForm.error = '';
      render();
    } else if (action === 'toggle-participant' && state.expenseForm) {
      const mid = btn.dataset.memberId;
      const idx = state.expenseForm.participant_ids.indexOf(mid);
      if (idx >= 0) state.expenseForm.participant_ids.splice(idx, 1);
      else state.expenseForm.participant_ids.push(mid);
      render();
    } else if (action === 'open-scan-receipt') {
      resetScanDraft();
      state.screen = 'scan_receipt';
      render();
    } else if (action === 'reset-scan') {
      resetScanDraft();
      render();
    } else if (action === 'toggle-paste-box' && state.scanDraft) {
      state.scanDraft.showPasteBox = !state.scanDraft.showPasteBox;
      render();
    } else if (action === 'parse-pasted-receipt' && state.scanDraft) {
      try {
        const parsed = AI.parseReceiptText(state.scanDraft.pasteText);
        const attached = AI.attachSuggestions(parsed, state.db);
        state.scanDraft.phase = 'review';
        state.scanDraft.store = attached.store || '';
        state.scanDraft.category = S.normalizeCategory(attached.category);
        state.scanDraft.date = attached.date || S.todayISO();
        state.scanDraft.totalStr = attached.totalPaise ? M.paiseToInput(attached.totalPaise) : '';
        state.scanDraft.items = attached.items || [];
        state.scanDraft.error = '';
        render();
      } catch (err) {
        state.scanDraft.error = err.message;
        render();
      }
    } else if (action === 'apply-scan-to-form' && state.scanDraft) {
      resetExpenseForm(null);
      state.expenseForm.description = state.scanDraft.store || 'Receipt expense';
      state.expenseForm.amountStr = state.scanDraft.totalStr || '';
      state.expenseForm.category = S.normalizeCategory(state.scanDraft.category);
      state.expenseForm.date = state.scanDraft.date || S.todayISO();
      state.expenseForm.paid_by = state.scanDraft.paid_by;
      state.expenseForm.items = state.scanDraft.items || [];
      state.screen = 'add_expense';
      render();
      showToast('Receipt details populated — review and save!');
    } else if (action === 'mark-settled') {
      const from = btn.dataset.from;
      const to = btn.dataset.to;
      const amount = Number(btn.dataset.amount);
      state.db = S.recordPayment({ from_member_id: from, to_member_id: to, amount, date: S.todayISO() }).db;
      render();
      showToast(`Marked ${M.formatPaise(amount)} from ${getMemberName(from)} to ${getMemberName(to)} as settled!`);
    } else if (action === 'toggle-payment-status') {
      const p = state.db.payments.find((x) => x.id === btn.dataset.paymentId);
      if (p) {
        const nextStatus = p.status === 'paid' ? 'disputed' : 'paid';
        state.db = S.setPaymentStatus(p.id, nextStatus).db;
        render();
        showToast(nextStatus === 'disputed' ? 'Settlement marked as disputed — balance restored.' : 'Settlement confirmed.');
      }
    } else if (action === 'open-expense-detail') {
      state.confirmDeleteExpenseId = null;
      state.modal = { type: 'expense_detail', expenseId: btn.dataset.expenseId };
      renderModal();
    } else if (action === 'edit-expense') {
      const exp = state.db.expenses.find((x) => x.id === btn.dataset.expenseId);
      if (exp) {
        state.modal = null;
        resetExpenseForm(exp);
        state.screen = 'add_expense';
        render();
      }
    } else if (action === 'ask-delete-expense') {
      state.confirmDeleteExpenseId = btn.dataset.expenseId;
      renderModal();
    } else if (action === 'confirm-delete-expense') {
      state.db = S.deleteExpense(btn.dataset.expenseId);
      state.modal = null;
      state.confirmDeleteExpenseId = null;
      render();
      showToast('Expense deleted.');
    } else if (action === 'open-reminder') {
      const memberId = btn.dataset.memberId;
      const amount = Number(btn.dataset.amount);
      const memberName = getMemberName(memberId);
      state.modal = {
        type: 'reminder',
        memberId,
        memberName,
        amount,
        amountFormatted: M.formatPaise(amount),
        tone: 'friendly',
        message: M.buildWhatsAppMessage(memberName, amount),
        loading: false,
        aiError: '',
      };
      renderModal();
    } else if (action === 'set-reminder-tone' && state.modal && state.modal.type === 'reminder') {
      state.modal.tone = btn.dataset.tone;
      renderModal();
    } else if (action === 'generate-ai-reminder' && state.modal && state.modal.type === 'reminder') {
      state.modal.loading = true;
      state.modal.aiError = '';
      renderModal();
      try {
        const msg = await AIAPI.generateSmartReminder({
          flatmateName: state.modal.memberName,
          amountFormatted: state.modal.amountFormatted,
          flatName: state.db.flat.name,
          tone: state.modal.tone,
        });
        state.modal.message = msg;
        S.logAIActivity('smart_reminder', null);
        state.db = S.loadDB();
      } catch (err) {
        state.modal.aiError = err.message;
      } finally {
        state.modal.loading = false;
        renderModal();
      }
    } else if (action === 'copy-reminder' && state.modal && state.modal.type === 'reminder') {
      try { await navigator.clipboard.writeText(state.modal.message); showToast('Reminder copied!'); } catch {}
    } else if (action === 'whatsapp-reminder' && state.modal && state.modal.type === 'reminder') {
      const text = encodeURIComponent(state.modal.message);
      window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
    } else if (action === 'close-modal' || (action === 'close-modal-backdrop' && e.target === btn)) {
      state.modal = null;
      renderModal();
    } else if (action === 'reset-flat') {
      S.resetAll();
      state.db = S.loadDB();
      state.currentMemberId = null;
      state.aiMessages = [];
      state.screen = 'welcome';
      render();
      showToast('Flat data cleared.');
    }
  });

  // --- Boot ---
  initScreen();
  render();
  if (AIAPI) {
    AIAPI.checkAIStatus().then((status) => {
      state.aiStatus = { ...status, checked: true };
      if (state.screen === 'settings') render();
    });
  }
})();
