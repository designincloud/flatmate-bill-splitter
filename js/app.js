/**
 * Bill Splitter for flatmates — Main Application Controller
 *
 * Screens:
 *   1. Start (create flat / share invite link / join by picking your name)
 *   2. Home ("You owe" / "You get" hero + simplified who-pays-whom + floating "+ Add expense")
 *   3. Add / Edit expense (amount, description, 8 categories, date, paid by, who shares, Equal/Custom)
 *   4. Scan receipt (never stores photo; review & edit items, history suggestions, tax/discount split, mismatch diff)
 *   5. Settle up ("Mark as Paid", "Remind on WhatsApp" editable message, receiver "Not received")
 *   6. History (expenses & payments newest first, month filter, edit & delete expenses)
 */

(function () {
  'use strict';

  const M = window.MoneyEngine;
  const S = window.FlatStore;
  const AI = window.ReceiptAI;

  // --- SVG Icon Library (crisp 1.8px Lucide-style icons, zero external dependencies) ---
  const ICONS = {
    home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>',
    settle: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h14l-4-4"/><path d="M17 14H3l4 4"/></svg>',
    history: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    share: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
    copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    camera: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    receipt: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    edit: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    alert: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    shield: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>',
    whatsapp: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.5 7.4L3 20l1.2-5.3A8.4 8.4 0 1 1 21 11.5z"/></svg>',
    chevronDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    chevronRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    sparkles: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
    bolt: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h8l-1 8 10-12h-8z"/></svg>',
    bag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    utensils: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v7a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V3"/><path d="M7 12v9"/><path d="M17 3v18"/><path d="M17 3c2 2 3 5 3 8h-3"/></svg>',
    wifi: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/></svg>',
    shirt: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9L6 10 3 7z"/></svg>',
    tag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a1.1 1.1 0 0 1 0 .8z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>',
  };

  function categoryIcon(catName) {
    const found = S.CATEGORIES.find((c) => c.id === catName);
    return ICONS[(found && found.icon) || 'tag'] || ICONS.tag;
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
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  }

  function formatMonthLabel(ym) {
    if (!ym || ym === 'all') return 'All months';
    const [y, m] = ym.split('-');
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  // --- App State ---
  const state = {
    db: S.loadDB(),
    currentMemberId: S.getCurrentMemberId(),
    screen: 'start', // 'start' | 'invite_share' | 'pick_member' | 'home' | 'add_expense' | 'scan_receipt' | 'settle_up' | 'history'
    historyMonth: 'all',
    confirmDeleteExpenseId: null,
    confirmDeletePaymentId: null,
    startForm: {
      flatName: '',
      yourName: '',
      flatmates: ['', ''],
      error: '',
    },
    expenseForm: null,
    scanDraft: null,
    modal: null, // null | { type: 'invite' | 'switch_member' | 'whatsapp' | 'expense_detail', ... }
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
    }, actionLabel ? 5000 : 2800);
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
    return { stats, transfers, me, myStats };
  }

  function resetExpenseForm(existingExpense) {
    const allIds = state.db.members.map((m) => m.id);
    const me = getMe();
    if (existingExpense) {
      const expShares = state.db.shares.filter((s) => s.expense_id === existingExpense.id);
      const expItems = state.db.items.filter((it) => it.expense_id === existingExpense.id);
      const customAmounts = {};
      for (const m of state.db.members) customAmounts[m.id] = '';
      for (const s of expShares) {
        customAmounts[s.member_id] = M.paiseToInput(s.amount);
      }
      state.expenseForm = {
        editingId: existingExpense.id,
        amountStr: M.paiseToInput(existingExpense.amount),
        description: existingExpense.description,
        category: existingExpense.category,
        date: existingExpense.date,
        paid_by: existingExpense.paid_by,
        participant_ids: expShares.map((s) => s.member_id),
        split_type: existingExpense.split_type === 'itemized' ? 'custom' : existingExpense.split_type,
        customAmounts,
        items: expItems.map((it) => ({
          name: it.name,
          price: it.price,
          assigned_member_ids: it.assigned_member_ids.slice(),
        })),
        subtotal: existingExpense.subtotal,
        tax_fee: existingExpense.tax_fee || 0,
        discount: existingExpense.discount || 0,
        error: '',
        returnTo: 'history',
      };
      return;
    }

    const customAmounts = {};
    for (const m of state.db.members) customAmounts[m.id] = '';
    state.expenseForm = {
      editingId: null,
      amountStr: '',
      description: '',
      category: 'Grocery',
      date: S.todayISO(),
      paid_by: me ? me.id : allIds[0],
      participant_ids: allIds.slice(),
      split_type: 'equal',
      customAmounts,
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
      category: 'Grocery',
      date: S.todayISO(),
      paid_by: me ? me.id : (state.db.members[0] && state.db.members[0].id),
      totalStr: '',
      taxFeeStr: '0',
      discountStr: '0',
      items: [], // { id, name, priceStr, assigned_member_ids, suggestion_source, matched_item_name }
      mode: 'local_parser',
    };
  }

  // --- Initial Route Resolution ---
  function initScreen() {
    const inviteCode = S.parseInviteCodeFromURL();
    if (state.db.flat && state.db.members.length > 0) {
      if (inviteCode && inviteCode === state.db.flat.invite_code) {
        state.screen = 'pick_member';
      } else if (state.currentMemberId && getMember(state.currentMemberId)) {
        state.screen = 'home';
      } else {
        state.screen = 'pick_member';
      }
    } else {
      state.screen = 'start';
    }
  }

  // --- Render Helpers ---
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
        <div class="header-actions">${rightHtml || ''}</div>
      </header>
    `;
  }

  function renderMainHeader() {
    const me = getMe();
    const flatName = state.db.flat ? state.db.flat.name : 'Flat';
    const right = `
      <button type="button" class="icon-btn" id="btn-header-invite" data-action="open-invite" aria-label="Share invite link" title="Share invite link">
        ${ICONS.share}
      </button>
      <button type="button" class="member-pill" id="btn-switch-member" data-action="open-switch-member" aria-label="Switch active flatmate">
        <span>${esc(me ? me.name : 'Pick')}</span>
        ${ICONS.chevronDown}
      </button>
    `;
    return renderHeader({
      title: flatName,
      subtitle: `${state.db.members.length} flatmates`,
      rightHtml: right,
    });
  }

  function renderBottomNav() {
    const tabs = [
      { id: 'home', label: 'Home', icon: ICONS.home },
      { id: 'settle_up', label: 'Settle up', icon: ICONS.settle },
      { id: 'history', label: 'History', icon: ICONS.history },
    ];
    return `
      <nav class="bottom-nav" aria-label="Primary navigation">
        ${tabs.map((t) => `
          <button type="button" id="nav-${t.id}" class="nav-item ${state.screen === t.id ? 'active' : ''}" data-action="nav" data-screen="${t.id}" aria-current="${state.screen === t.id ? 'page' : 'false'}">
            ${t.icon}
            <span>${t.label}</span>
          </button>
        `).join('')}
      </nav>
    `;
  }

  // --- SCREEN 1: START / CREATE FLAT ---
  function renderStartScreen() {
    const f = state.startForm;
    return `
      <main class="screen-content no-nav">
        <div class="start-brand">
          <div class="brand-mark">${ICONS.home}</div>
          <div>
            <h1 class="start-title">Bill Splitter</h1>
            <p class="start-sub">Calm, fair expense tracking for flatmates</p>
          </div>
        </div>

        <form id="create-flat-form" class="card stack" style="gap: 14px;" novalidate>
          <div class="field">
            <label class="field-label" for="input-flat-name">Flat name</label>
            <input id="input-flat-name" class="input" type="text" placeholder="e.g. Koramangala 3BHK" value="${esc(f.flatName)}" autocomplete="off" />
          </div>

          <div class="field">
            <label class="field-label" for="input-your-name">Your name</label>
            <input id="input-your-name" class="input" type="text" placeholder="e.g. Priya" value="${esc(f.yourName)}" autocomplete="off" />
          </div>

          <div class="field">
            <label class="field-label">Flatmates' names</label>
            <div class="flatmate-list">
              ${f.flatmates.map((name, idx) => `
                <div class="flatmate-row">
                  <input id="input-flatmate-${idx}" class="input" data-flatmate-idx="${idx}" type="text" placeholder="Flatmate ${idx + 1} (e.g. ${idx === 0 ? 'Rahul' : idx === 1 ? 'Aarav' : 'Meera'})" value="${esc(name)}" autocomplete="off" />
                  ${f.flatmates.length > 1 ? `
                    <button type="button" class="icon-btn" data-action="remove-flatmate" data-idx="${idx}" aria-label="Remove flatmate">${ICONS.close}</button>
                  ` : ''}
                </div>
              `).join('')}
            </div>
            ${f.flatmates.length < 6 ? `
              <button type="button" id="btn-add-flatmate" class="btn btn-soft btn-sm" data-action="add-flatmate" style="align-self: flex-start; margin-top: 4px;">
                ${ICONS.plus} Add flatmate
              </button>
            ` : ''}
            <span class="field-hint">Best for 3–4 flatmates. No passwords needed — everyone joins via link.</span>
          </div>

          ${f.error ? `<div class="callout error" role="alert">${ICONS.alert}<span>${esc(f.error)}</span></div>` : ''}

          <button type="submit" id="btn-create-flat" class="btn btn-primary btn-block">Create flat & get invite link</button>
        </form>

        <div style="text-align: center; padding-top: 4px;">
          <button type="button" id="btn-load-demo" class="btn btn-secondary btn-block" data-action="load-demo">
            Explore with a sample flat (4 flatmates)
          </button>
          <p class="field-hint" style="margin: 8px 0 0;">Loads realistic Indian bills (BESCOM, Wi-Fi, Blinkit, Laundry) so you can try everything right away.</p>
        </div>
      </main>
    `;
  }

  // --- SCREEN 1B: SHARE INVITE LINK (right after flat creation) ---
  function renderInviteShareScreen() {
    const flat = state.db.flat;
    const link = S.buildInviteLink(flat);
    const waText = `Join our flat "${flat.name}" on Bill Splitter. Open the link and pick your name (no password): ${link}`;
    return `
      ${renderHeader({ title: 'Invite flatmates', subtitle: flat.name })}
      <main class="screen-content no-nav">
        <div class="card stack" style="gap: 14px; text-align: center; align-items: center;">
          <div class="empty-icon" style="background: var(--teal-soft); border-color: var(--teal-border);">${ICONS.check}</div>
          <div>
            <h2 style="margin: 0; font-size: 20px;">${esc(flat.name)} is ready!</h2>
            <p class="row-sub" style="margin-top: 4px;">Share this link with ${state.db.members.slice(1).map((m) => esc(m.name)).join(', ')}. Anyone opening it picks their name.</p>
          </div>

          <div class="invite-link-box" style="width: 100%; text-align: left;">${esc(link)}</div>

          <div class="grid-2" style="width: 100%;">
            <button type="button" id="btn-copy-invite" class="btn btn-secondary" data-action="copy-invite">
              ${ICONS.copy} Copy link
            </button>
            <a class="btn btn-whatsapp" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">
              ${ICONS.whatsapp} WhatsApp
            </a>
          </div>
          <p class="field-hint" style="margin: 0;">Invite code: <strong>${esc(flat.invite_code)}</strong> · No passwords required</p>
        </div>

        <button type="button" id="btn-go-home" class="btn btn-primary btn-block" data-action="nav" data-screen="home">
          Go to Home
        </button>
      </main>
    `;
  }

  // --- SCREEN 1C: PICK YOUR NAME (when opening invite link) ---
  function renderPickMemberScreen() {
    const flat = state.db.flat;
    return `
      <main class="screen-content no-nav">
        <div class="start-brand">
          <div class="brand-mark">${ICONS.home}</div>
          <div>
            <h1 class="start-title">${esc(flat.name)}</h1>
            <p class="start-sub">Pick your name to open the flat. No password needed.</p>
          </div>
        </div>

        <div class="stack" style="gap: 10px; margin-top: 8px;">
          ${state.db.members.map((m) => `
            <button type="button" id="btn-pick-${esc(m.id)}" class="member-pick-btn" data-action="pick-member" data-member-id="${esc(m.id)}">
              <span style="display: flex; align-items: center; gap: 12px;">
                <span class="avatar">${esc(initials(m.name))}</span>
                <span>${esc(m.name)}</span>
              </span>
              ${ICONS.chevronRight}
            </button>
          `).join('')}
        </div>
      </main>
    `;
  }

  // --- SCREEN 2: HOME ---
  function renderHomeScreen() {
    const { transfers, me, myStats } = getDerived();
    const myId = me ? me.id : null;

    let heroClass = 'settled';
    let kicker = 'All settled up';
    let heroAmount = '₹0';
    if (myStats.net > 0) {
      heroClass = 'get';
      kicker = 'You get';
      heroAmount = M.formatPaise(myStats.net);
    } else if (myStats.net < 0) {
      heroClass = 'owe';
      kicker = 'You owe';
      heroAmount = M.formatPaise(Math.abs(myStats.net));
    }

    // Sort transfers involving me first
    const orderedTransfers = transfers.slice().sort((a, b) => {
      const aMe = a.from_member_id === myId || a.to_member_id === myId ? 0 : 1;
      const bMe = b.from_member_id === myId || b.to_member_id === myId ? 0 : 1;
      return aMe - bMe || b.amount - a.amount;
    });

    const hasRecords = state.db.expenses.length > 0 || state.db.payments.length > 0;

    return `
      ${renderMainHeader()}
      <main class="screen-content">
        <section class="balance-hero ${heroClass}" aria-label="Your net balance">
          <p class="balance-kicker">
            <span>${kicker}</span>
            ${myStats.net > 0 ? '<span class="badge get" style="margin-left:auto;">Money owed to you</span>' : ''}
            ${myStats.net < 0 ? '<span class="badge owe" style="margin-left:auto;">Pending to pay</span>' : ''}
          </p>
          <p class="balance-amount" id="home-balance-amount">${heroAmount}</p>
          <div class="balance-meta">
            <span>You paid <strong>${M.formatPaise(myStats.paid)}</strong></span>
            <span>Your share <strong>${M.formatPaise(myStats.share)}</strong></span>
          </div>
        </section>

        <div class="section-header">
          <h2 class="section-label">Who pays whom</h2>
          ${orderedTransfers.length > 0 ? `
            <button type="button" class="btn-link" data-action="nav" data-screen="settle_up" style="padding: 4px 0;">Settle up</button>
          ` : ''}
        </div>

        ${orderedTransfers.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${hasRecords ? ICONS.check : ICONS.receipt}</div>
            <p class="empty-title">${hasRecords ? 'Everyone is settled up!' : 'No expenses yet'}</p>
            <p class="empty-text">${hasRecords
              ? 'Zero pending balances across the flat. Add your next bill whenever it comes up.'
              : 'Tap "+ Add expense" below to log your first grocery, electricity, or Wi-Fi bill.'
            }</p>
          </div>
        ` : `
          <div class="stack">
            ${orderedTransfers.map((t) => {
              const fromName = getMemberName(t.from_member_id);
              const toName = getMemberName(t.to_member_id);
              const iOwe = t.from_member_id === myId;
              const iGet = t.to_member_id === myId;
              const cardCls = iOwe ? 'involve-owe' : iGet ? 'involve-get' : '';
              const amtCls = iOwe ? 'owe' : iGet ? 'get' : 'neutral';
              const avatarCls = iOwe ? 'owe' : iGet ? 'get' : 'neutral';
              const otherName = iOwe ? toName : fromName;

              let titleHtml = `${esc(fromName)} pays ${esc(toName)}`;
              let subText = 'Between flatmates';
              if (iOwe) {
                titleHtml = `You owe ${esc(toName)}`;
                subText = 'Pay by UPI, then mark paid';
              } else if (iGet) {
                titleHtml = `${esc(fromName)} owes you`;
                subText = 'You get this back via UPI';
              }

              return `
                <div class="transfer-card ${cardCls}" data-action="nav" data-screen="settle_up" role="button" tabindex="0" style="cursor:pointer;">
                  <div class="transfer-main">
                    <div class="avatar ${avatarCls}">${esc(initials(otherName))}</div>
                    <div style="min-width:0;">
                      <p class="row-title">${titleHtml}</p>
                      <p class="row-sub">${subText}</p>
                    </div>
                  </div>
                  <div class="row-amount ${amtCls}">
                    ${M.formatPaise(t.amount)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}

        ${orderedTransfers.length > 0 ? `
          <p class="field-hint" style="margin: 0; text-align: center;">
            Simplified to ${orderedTransfers.length} payment${orderedTransfers.length === 1 ? '' : 's'} — fewest needed to settle everyone.
          </p>
        ` : ''}
      </main>

      <button type="button" id="fab-add-expense" class="fab" data-action="open-add-expense" aria-label="Add expense">
        ${ICONS.plus}
        <span>Add expense</span>
      </button>
      ${renderBottomNav()}
    `;
  }

  // --- SCREEN 3: ADD / EDIT EXPENSE ---
  function computeExpenseFormValidation() {
    const f = state.expenseForm;
    const totalPaise = M.rupeesToPaise(f.amountStr);
    const hasAmount = totalPaise !== null && totalPaise > 0;
    const participants = f.participant_ids.filter((id) => getMember(id));

    if (f.split_type === 'equal') {
      const shares = hasAmount && participants.length > 0
        ? M.splitEqual(totalPaise, participants)
        : [];
      const hasRemainder = hasAmount && participants.length > 0 && (totalPaise % participants.length !== 0);
      return {
        valid: hasAmount && participants.length > 0,
        totalPaise: totalPaise || 0,
        shares,
        diffPaise: 0,
        hasRemainder,
      };
    }

    // Custom amounts
    let customSum = 0;
    let invalidInput = false;
    const shares = [];
    for (const m of state.db.members) {
      const raw = (f.customAmounts[m.id] || '').trim();
      if (raw === '') continue;
      const p = M.rupeesToPaise(raw);
      if (p === null) {
        invalidInput = true;
      } else if (p > 0) {
        customSum += p;
        shares.push({ member_id: m.id, amount: p });
      }
    }
    const diffPaise = (totalPaise || 0) - customSum;
    return {
      valid: hasAmount && !invalidInput && diffPaise === 0 && shares.length > 0,
      totalPaise: totalPaise || 0,
      customSum,
      diffPaise,
      invalidInput,
      shares,
    };
  }

  function renderSplitPreviewHTML() {
    const f = state.expenseForm;
    const v = computeExpenseFormValidation();

    if (f.split_type === 'equal') {
      if (v.totalPaise <= 0 || f.participant_ids.length === 0) {
        return `<p class="field-hint" style="margin:0;">Enter an amount and pick who shares it to preview each share.</p>`;
      }
      return `
        <div class="stack" style="gap: 6px;">
          ${v.shares.map((s) => `
            <div class="summary-line">
              <span>${esc(getMemberName(s.member_id))}</span>
              <strong class="tabular">${M.formatPaise(s.amount)}</strong>
            </div>
          `).join('')}
          ${v.hasRemainder ? `<p class="field-hint" style="margin: 4px 0 0;">Leftover paise shared one at a time so total matches ${M.formatPaise(v.totalPaise)} exactly.</p>` : ''}
        </div>
      `;
    }

    // Custom split status bar
    if (v.totalPaise <= 0) {
      return `<p class="field-hint" style="margin:0;">Enter the total amount above, then fill in each person's share.</p>`;
    }
    if (v.invalidInput) {
      return `<div class="callout error">${ICONS.alert}<span>Please enter valid rupee amounts (up to 2 decimal places).</span></div>`;
    }
    if (v.diffPaise === 0 && v.shares.length > 0) {
      return `<div class="callout success">${ICONS.check}<span>Matches total exactly: <strong>${M.formatPaise(v.totalPaise)}</strong></span></div>`;
    }
    if (v.diffPaise > 0) {
      return `<div class="callout warn">${ICONS.alert}<span><strong>${M.formatPaise(v.diffPaise)}</strong> remaining to assign (${M.formatPaise(v.customSum)} of ${M.formatPaise(v.totalPaise)}).</span></div>`;
    }
    return `<div class="callout error">${ICONS.alert}<span>Over total by <strong>${M.formatPaise(Math.abs(v.diffPaise))}</strong> (${M.formatPaise(v.customSum)} vs ${M.formatPaise(v.totalPaise)}).</span></div>`;
  }

  function renderAddExpenseScreen() {
    const f = state.expenseForm;
    const isEdit = Boolean(f.editingId);
    const v = computeExpenseFormValidation();

    return `
      ${renderHeader({
        title: isEdit ? 'Edit expense' : 'Add expense',
        subtitle: f.items && f.items.length > 0 ? `${f.items.length} receipt items attached` : 'Split fairly in paise',
        backAction: 'cancel-expense',
      })}
      <main class="screen-content no-nav">
        ${!isEdit ? `
          <button type="button" id="btn-open-scan" class="btn btn-soft btn-block" data-action="open-scan">
            ${ICONS.camera}
            <span>Scan receipt photo (AI item split)</span>
          </button>
        ` : ''}

        <form id="expense-form" class="stack" style="gap: 16px;" novalidate>
          <div class="card stack" style="gap: 14px;">
            <div class="field">
              <label class="field-label" for="exp-amount">Amount</label>
              <div class="amount-input-wrap">
                <span class="amount-prefix">₹</span>
                <input id="exp-amount" class="input amount-hero" type="text" inputmode="decimal" placeholder="0" value="${esc(f.amountStr)}" autocomplete="off" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="exp-desc">Description</label>
              <input id="exp-desc" class="input" type="text" placeholder="e.g. Blinkit groceries, BESCOM bill" value="${esc(f.description)}" autocomplete="off" />
            </div>

            <div class="field">
              <label class="field-label" for="exp-date">Date</label>
              <input id="exp-date" class="input" type="date" value="${esc(f.date)}" />
            </div>
          </div>

          <div class="card stack" style="gap: 10px;">
            <span class="field-label">Category</span>
            <div class="chip-grid" role="group" aria-label="Expense category">
              ${S.CATEGORIES.map((c) => `
                <button type="button" class="chip ${f.category === c.id ? 'selected' : ''}" data-action="set-category" data-category="${esc(c.id)}">
                  ${esc(c.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="card stack" style="gap: 14px;">
            <div class="field">
              <span class="field-label">Who paid?</span>
              <div class="chip-grid" role="group" aria-label="Who paid">
                ${state.db.members.map((m) => `
                  <button type="button" class="chip ${f.paid_by === m.id ? 'selected' : ''}" data-action="set-payer" data-member-id="${esc(m.id)}">
                    ${esc(m.name)}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="divider"></div>

            <div class="field">
              <span class="field-label">Split method</span>
              <div class="segmented" role="tablist">
                <button type="button" id="seg-equal" class="seg-btn ${f.split_type === 'equal' ? 'active' : ''}" data-action="set-split-type" data-split="equal">Equal</button>
                <button type="button" id="seg-custom" class="seg-btn ${f.split_type === 'custom' ? 'active' : ''}" data-action="set-split-type" data-split="custom">Custom amounts</button>
              </div>
            </div>

            ${f.split_type === 'equal' ? `
              <div class="field">
                <div class="section-header">
                  <span class="field-label">Who shares it?</span>
                  <button type="button" class="btn-link" data-action="toggle-all-participants" style="padding:2px 0; font-size:13px;">
                    ${f.participant_ids.length === state.db.members.length ? 'Only me' : 'Select everyone'}
                  </button>
                </div>
                <div class="chip-grid" role="group" aria-label="Who shares this expense">
                  ${state.db.members.map((m) => {
                    const checked = f.participant_ids.includes(m.id);
                    return `
                      <button type="button" class="chip ${checked ? 'selected' : ''}" data-action="toggle-participant" data-member-id="${esc(m.id)}" aria-pressed="${checked}">
                        ${checked ? ICONS.check : ''}
                        <span>${esc(m.name)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : `
              <div class="field">
                <div class="section-header">
                  <span class="field-label">Amount per person (₹)</span>
                  <button type="button" class="btn-link" data-action="fill-equal-custom" style="padding:2px 0; font-size:13px;">Split equally</button>
                </div>
                <div>
                  ${state.db.members.map((m) => `
                    <div class="split-row">
                      <label for="custom-${esc(m.id)}" style="font-weight: 500;">${esc(m.name)}</label>
                      <input id="custom-${esc(m.id)}" class="input" data-custom-member="${esc(m.id)}" type="text" inputmode="decimal" placeholder="0" value="${esc(f.customAmounts[m.id] || '')}" />
                    </div>
                  `).join('')}
                </div>
              </div>
            `}

            <div id="split-preview-box" class="card surface tight">
              ${renderSplitPreviewHTML()}
            </div>
          </div>

          ${f.error ? `<div class="callout error" role="alert">${ICONS.alert}<span>${esc(f.error)}</span></div>` : ''}

          <button type="submit" id="btn-save-expense" class="btn btn-primary btn-block" ${v.valid ? '' : 'disabled'}>
            ${isEdit ? 'Save changes' : 'Save expense'}
          </button>
        </form>
      </main>
    `;
  }

  // --- SCREEN 4: SCAN RECEIPT ---
  function computeScanSummary() {
    const d = state.scanDraft;
    const allIds = state.db.members.map((m) => m.id);
    const itemsPaise = d.items.map((it) => ({
      name: it.name,
      price: M.rupeesToPaise(it.priceStr) || 0,
      assigned_member_ids: it.assigned_member_ids.length > 0 ? it.assigned_member_ids : allIds,
    }));
    const taxPaise = M.rupeesToPaise(d.taxFeeStr) || 0;
    const discPaise = M.absRupeesToPaise(d.discountStr) || 0;
    const receiptTotalPaise = M.rupeesToPaise(d.totalStr);
    const calc = M.calculateItemizedShares(itemsPaise, taxPaise, discPaise, allIds);
    const diffPaise = receiptTotalPaise !== null ? receiptTotalPaise - calc.computedTotal : 0;
    return { itemsPaise, taxPaise, discPaise, receiptTotalPaise, calc, diffPaise };
  }

  function renderScanSummaryHTML() {
    const d = state.scanDraft;
    const { taxPaise, discPaise, receiptTotalPaise, calc, diffPaise } = computeScanSummary();
    const mismatch = receiptTotalPaise !== null && diffPaise !== 0;

    return `
      <div class="stack" style="gap: 10px;">
        ${mismatch ? `
          <div class="callout warn" role="alert" style="flex-direction: column; align-items: stretch; gap: 8px;">
            <div style="display:flex; gap:8px; align-items:flex-start;">
              ${ICONS.alert}
              <div>
                <strong>Totals don't match — difference of ${M.formatPaise(Math.abs(diffPaise))}</strong>
                <div style="margin-top:2px;">Items + tax − discount = <strong>${M.formatPaise(calc.computedTotal)}</strong>, Receipt total = <strong>${M.formatPaise(receiptTotalPaise)}</strong>.</div>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="match-computed-total" style="align-self:flex-start;">
              Use ${M.formatPaise(calc.computedTotal)} as total
            </button>
          </div>
        ` : (receiptTotalPaise !== null && calc.computedTotal > 0 ? `
          <div class="callout success">${ICONS.check}<span>Items + tax − discount matches the receipt total (<strong>${M.formatPaise(calc.computedTotal)}</strong>).</span></div>
        ` : '')}

        <div class="card surface tight">
          <div class="summary-line"><span class="text-muted">Items subtotal</span><span class="tabular">${M.formatPaise(calc.itemsTotal)}</span></div>
          <div class="summary-line"><span class="text-muted">Taxes & fees (proportional)</span><span class="tabular">+${M.formatPaise(taxPaise)}</span></div>
          <div class="summary-line"><span class="text-muted">Discounts (proportional)</span><span class="tabular">−${M.formatPaise(discPaise)}</span></div>
          <div class="summary-line total"><span>Calculated total</span><span class="tabular">${M.formatPaise(calc.computedTotal)}</span></div>

          <div class="divider" style="margin: 10px 0;"></div>
          <span class="field-label" style="display:block; margin-bottom:6px;">Each person's share</span>
          ${state.db.members.map((m) => {
            const bm = calc.byMember[m.id];
            if (!bm) return '';
            return `
              <div class="summary-line">
                <span>
                  <strong>${esc(m.name)}</strong>
                  <span class="field-hint" style="display:block;">Items ${M.formatPaise(bm.items)}${bm.tax ? ` · Tax +${M.formatPaise(bm.tax)}` : ''}${bm.discount ? ` · Disc −${M.formatPaise(bm.discount)}` : ''}</span>
                </span>
                <strong class="tabular">${M.formatPaise(bm.total)}</strong>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderScanReceiptScreen() {
    const d = state.scanDraft;
    const hasPastHistory = state.db.items && state.db.items.length > 0;

    return `
      ${renderHeader({
        title: 'Scan receipt',
        subtitle: 'Review & assign before saving',
        backAction: 'back-to-add-expense',
      })}
      <main class="screen-content no-nav">
        <div class="callout teal">
          ${ICONS.shield}
          <span><strong>Privacy first:</strong> receipt photos are never stored. Everything is editable and never saved automatically.</span>
        </div>

        ${d.phase === 'upload' || d.phase === 'error' ? `
          <label class="scan-dropzone" for="receipt-file-input">
            <input id="receipt-file-input" type="file" accept="image/*" capture="environment" class="sr-only" />
            <div class="empty-icon" style="border-color: var(--teal-border);">${ICONS.camera}</div>
            <strong style="font-size: 16px; color: var(--teal-hover);">Take photo or upload receipt</strong>
            <span class="field-hint">JPG, PNG, or WebP · Not stored anywhere</span>
          </label>

          ${d.phase === 'error' ? `
            <div class="callout warn" role="alert" style="flex-direction: column; align-items: stretch; gap: 10px;">
              <div style="display:flex; gap:8px; align-items:flex-start;">
                ${ICONS.alert}
                <span>${esc(d.error)}</span>
              </div>
              <button type="button" id="btn-scan-manual" class="btn btn-secondary btn-sm" data-action="back-to-add-expense" style="align-self:flex-start;">
                Enter manually instead
              </button>
            </div>
          ` : ''}

          <div class="card stack" style="gap: 10px;">
            <span class="field-label">Quick try — sample Indian receipts</span>
            <p class="field-hint" style="margin:0;">
              ${hasPastHistory
                ? 'Uses your flat\'s past items to pre-suggest who shares similar items (e.g. Milk, Paneer, Eggs, Chicken).'
                : 'No past item history yet, so everyone will be selected by default.'}
            </p>
            <div class="stack" style="gap: 8px;">
              ${AI.SAMPLE_RECEIPTS.map((sr) => `
                <button type="button" id="btn-sample-${esc(sr.id)}" class="member-pick-btn" style="min-height: 52px;" data-action="load-sample-receipt" data-sample-id="${esc(sr.id)}">
                  <span style="text-align:left;">
                    <strong style="display:block; font-size:15px;">${esc(sr.label)}</strong>
                    <span class="field-hint" style="font-weight:400;">${esc(sr.note)}</span>
                  </span>
                  ${ICONS.chevronRight}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="card stack" style="gap: 10px;">
            <button type="button" class="btn-link" data-action="toggle-paste-box" style="text-align:left; padding:0; display:flex; align-items:center; justify-content:space-between;">
              <span>Or paste receipt text to auto-parse</span>
              ${ICONS.chevronDown}
            </button>
            ${d.showPasteBox ? `
              <textarea id="receipt-paste-text" class="textarea" placeholder="Amul Milk 1L    66.00&#10;Eggs 12 pcs     110&#10;GST             14.50&#10;Discount        -20&#10;Total           170.50">${esc(d.pasteText)}</textarea>
              <button type="button" id="btn-parse-text" class="btn btn-primary btn-sm" data-action="parse-receipt-text">Parse receipt text</button>
            ` : ''}
          </div>

          <button type="button" class="btn btn-secondary btn-block" data-action="back-to-add-expense">
            Enter manually
          </button>
        ` : ''}

        ${d.phase === 'scanning' ? `
          <div class="empty-state">
            <div class="empty-icon">${ICONS.sparkles}</div>
            <p class="empty-title">Reading receipt...</p>
            <p class="empty-text">Extracting total, date, items, taxes, and matching past splits.</p>
          </div>
        ` : ''}

        ${d.phase === 'review' ? `
          <div class="card stack" style="gap: 12px;">
            <div class="section-header">
              <span class="field-label">Receipt details</span>
              <span class="badge teal">${d.mode === 'live_ai' ? 'AI extracted' : 'Editable draft'}</span>
            </div>

            <div class="field">
              <label class="field-label" for="scan-store">Store / description</label>
              <input id="scan-store" class="input" type="text" value="${esc(d.store)}" />
            </div>

            <div class="grid-2">
              <div class="field">
                <label class="field-label" for="scan-date">Date</label>
                <input id="scan-date" class="input" type="date" value="${esc(d.date)}" />
              </div>
              <div class="field">
                <label class="field-label" for="scan-total">Receipt total (₹)</label>
                <input id="scan-total" class="input tabular" type="text" inputmode="decimal" value="${esc(d.totalStr)}" />
              </div>
            </div>

            <div class="grid-2">
              <div class="field">
                <label class="field-label" for="scan-tax">Taxes & fees (₹)</label>
                <input id="scan-tax" class="input tabular" type="text" inputmode="decimal" value="${esc(d.taxFeeStr)}" />
              </div>
              <div class="field">
                <label class="field-label" for="scan-discount">Discount (₹)</label>
                <input id="scan-discount" class="input tabular" type="text" inputmode="decimal" value="${esc(d.discountStr)}" />
              </div>
            </div>

            <div class="field">
              <span class="field-label">Paid by</span>
              <div class="chip-grid">
                ${state.db.members.map((m) => `
                  <button type="button" class="chip sm ${d.paid_by === m.id ? 'selected' : ''}" data-action="scan-set-payer" data-member-id="${esc(m.id)}">${esc(m.name)}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="section-header">
            <h2 class="section-label">Items (${d.items.length})</h2>
            <button type="button" class="btn-link" data-action="scan-add-item" style="padding:2px 0;">+ Add item</button>
          </div>

          <div class="stack" style="gap: 10px;">
            ${d.items.map((it, idx) => `
              <div class="scan-item-card">
                <div class="scan-item-top">
                  <input class="input item-name" data-scan-item-name="${idx}" type="text" placeholder="Item name" value="${esc(it.name)}" />
                  <input class="input item-price" data-scan-item-price="${idx}" type="text" inputmode="decimal" placeholder="0" value="${esc(it.priceStr)}" />
                  <button type="button" class="icon-btn plain" style="width:36px; height:36px;" data-action="scan-remove-item" data-idx="${idx}" aria-label="Remove item">${ICONS.trash}</button>
                </div>

                <div class="chip-grid">
                  ${state.db.members.map((m) => {
                    const checked = it.assigned_member_ids.includes(m.id);
                    return `
                      <button type="button" class="chip sm ${checked ? 'selected' : ''}" data-action="scan-toggle-item-member" data-idx="${idx}" data-member-id="${esc(m.id)}">
                        ${esc(m.name)}
                      </button>
                    `;
                  }).join('')}
                </div>

                <div class="field-hint" style="display:flex; align-items:center; gap:5px;">
                  ${it.suggestion_source === 'history'
                    ? `${ICONS.sparkles}<span>Suggested from past split: "${esc(it.matched_item_name)}"</span>`
                    : `<span>Everyone selected (no past match)</span>`}
                </div>
              </div>
            `).join('')}
          </div>

          <div id="scan-summary-box">
            ${renderScanSummaryHTML()}
          </div>

          <div class="grid-2">
            <button type="button" class="btn btn-secondary" data-action="scan-reset">Scan another</button>
            <button type="button" id="btn-save-scanned" class="btn btn-primary" data-action="save-scanned-expense" ${d.items.length === 0 ? 'disabled' : ''}>Save expense</button>
          </div>
        ` : ''}
      </main>
    `;
  }

  // --- SCREEN 5: SETTLE UP ---
  function renderSettleUpScreen() {
    const { transfers, me } = getDerived();
    const myId = me ? me.id : null;

    // Sort transfers involving me first
    const orderedTransfers = transfers.slice().sort((a, b) => {
      const aMe = a.from_member_id === myId || a.to_member_id === myId ? 0 : 1;
      const bMe = b.from_member_id === myId || b.to_member_id === myId ? 0 : 1;
      return aMe - bMe || b.amount - a.amount;
    });

    // Recent recorded payments (newest first, up to 10)
    const recentPayments = state.db.payments
      .slice()
      .sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at))
      .slice(0, 10);

    return `
      ${renderMainHeader()}
      <main class="screen-content">
        <div class="section-header">
          <h2 class="section-label">Pending payments</h2>
          <span class="field-hint">Pay via UPI outside app</span>
        </div>

        ${orderedTransfers.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${ICONS.check}</div>
            <p class="empty-title">All settled up!</p>
            <p class="empty-text">No pending UPI payments right now. Balances across all flatmates are zero.</p>
          </div>
        ` : `
          <div class="stack">
            ${orderedTransfers.map((t, idx) => {
              const fromName = getMemberName(t.from_member_id);
              const toName = getMemberName(t.to_member_id);
              const iOwe = t.from_member_id === myId;
              const iGet = t.to_member_id === myId;
              const amtCls = iOwe ? 'owe' : iGet ? 'get' : 'neutral';

              return `
                <div class="settle-card">
                  <div class="settle-top">
                    <div class="transfer-main">
                      <div class="avatar ${iOwe ? 'owe' : iGet ? 'get' : 'neutral'}">${esc(initials(fromName))}</div>
                      <div>
                        <p class="row-title">${iOwe ? `You pay ${esc(toName)}` : iGet ? `${esc(fromName)} pays you` : `${esc(fromName)} pays ${esc(toName)}`}</p>
                        <p class="row-sub">${iOwe ? 'Send via UPI, then tap Mark as Paid' : iGet ? 'Waiting for UPI transfer' : 'Suggested minimal transfer'}</p>
                      </div>
                    </div>
                    <div class="row-amount ${amtCls}">${M.formatPaise(t.amount)}</div>
                  </div>
                  <div class="settle-actions">
                    <button type="button" id="btn-mark-paid-${idx}" class="btn btn-primary btn-sm" data-action="mark-paid" data-from="${esc(t.from_member_id)}" data-to="${esc(t.to_member_id)}" data-amount="${t.amount}">
                      ${ICONS.check} Mark as Paid
                    </button>
                    <button type="button" id="btn-remind-${idx}" class="btn btn-whatsapp btn-sm" data-action="open-whatsapp" data-from="${esc(t.from_member_id)}" data-amount="${t.amount}">
                      ${ICONS.whatsapp} Remind
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}

        ${recentPayments.length > 0 ? `
          <div class="section-header" style="margin-top: 6px;">
            <h2 class="section-label">Recorded payments</h2>
          </div>
          <div class="stack">
            ${recentPayments.map((p) => {
              const fromName = getMemberName(p.from_member_id);
              const toName = getMemberName(p.to_member_id);
              const isReceiver = p.to_member_id === myId;
              const isPaid = p.status === 'paid';
              return `
                <div class="card tight stack" style="gap: 8px;">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
                    <div>
                      <p class="row-title">${esc(fromName)} paid ${esc(toName)}</p>
                      <p class="row-sub">${formatDateDisplay(p.date)} · ${isPaid
                        ? '<span class="text-teal">Paid</span>'
                        : '<span class="text-owe">Not received (balance restored)</span>'}</p>
                    </div>
                    <strong class="tabular" style="font-size:16px; ${isPaid ? '' : 'text-decoration: line-through; color: var(--text-muted);'}">${M.formatPaise(p.amount)}</strong>
                  </div>
                  ${isPaid && isReceiver ? `
                    <button type="button" class="btn btn-danger-soft btn-sm" data-action="dispute-payment" data-payment-id="${esc(p.id)}" style="align-self:flex-start;">
                      Not received
                    </button>
                  ` : ''}
                  ${!isPaid && isReceiver ? `
                    <button type="button" class="btn btn-soft btn-sm" data-action="restore-payment" data-payment-id="${esc(p.id)}" style="align-self:flex-start;">
                      Mark received
                    </button>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </main>
      ${renderBottomNav()}
    `;
  }

  // --- SCREEN 6: HISTORY ---
  function renderHistoryScreen() {
    const me = getMe();
    const myId = me ? me.id : null;

    // Gather distinct YYYY-MM values across expenses and payments
    const monthSet = new Set();
    for (const e of state.db.expenses) {
      if (e.date && e.date.length >= 7) monthSet.add(e.date.slice(0, 7));
    }
    for (const p of state.db.payments) {
      if (p.date && p.date.length >= 7) monthSet.add(p.date.slice(0, 7));
    }
    const months = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

    const combined = [
      ...state.db.expenses.map((e) => ({ kind: 'expense', date: e.date, created_at: e.created_at, data: e })),
      ...state.db.payments.map((p) => ({ kind: 'payment', date: p.date, created_at: p.created_at, data: p })),
    ]
      .filter((entry) => state.historyMonth === 'all' || (entry.date && entry.date.startsWith(state.historyMonth)))
      .sort((a, b) => (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || '')));

    const monthExpenseTotal = combined
      .filter((e) => e.kind === 'expense')
      .reduce((sum, e) => sum + e.data.amount, 0);

    return `
      ${renderMainHeader()}
      <main class="screen-content">
        <div class="month-strip" role="group" aria-label="Filter by month">
          <button type="button" class="chip sm ${state.historyMonth === 'all' ? 'selected' : ''}" data-action="set-month" data-month="all">All months</button>
          ${months.map((m) => `
            <button type="button" class="chip sm ${state.historyMonth === m ? 'selected' : ''}" data-action="set-month" data-month="${esc(m)}">${esc(formatMonthLabel(m))}</button>
          `).join('')}
        </div>

        ${combined.length > 0 ? `
          <div class="card surface tight" style="display:flex; align-items:center; justify-content:space-between;">
            <span class="row-sub" style="margin:0;">${state.historyMonth === 'all' ? 'Total flat expenses' : `Expenses in ${formatMonthLabel(state.historyMonth)}`}</span>
            <strong class="tabular" style="font-size:16px;">${M.formatPaise(monthExpenseTotal)}</strong>
          </div>
        ` : ''}

        ${combined.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${ICONS.history}</div>
            <p class="empty-title">Nothing here yet</p>
            <p class="empty-text">Expenses and UPI payments will show up here, newest first.</p>
          </div>
        ` : `
          <div class="stack">
            ${combined.map((entry) => {
              if (entry.kind === 'expense') {
                const exp = entry.data;
                const expShares = state.db.shares.filter((s) => s.expense_id === exp.id);
                const myShareObj = expShares.find((s) => s.member_id === myId);
                const myShare = myShareObj ? myShareObj.amount : 0;
                const myDelta = (exp.paid_by === myId ? exp.amount : 0) - myShare;
                const splitLabel = exp.split_type === 'itemized' ? 'Itemized' : exp.split_type === 'custom' ? 'Custom' : 'Equal';
                const confirming = state.confirmDeleteExpenseId === exp.id;

                let impactHtml = `<span class="badge neutral">Not involved</span>`;
                if (myDelta > 0) impactHtml = `<span class="badge get">You get ${M.formatPaise(myDelta)}</span>`;
                else if (myDelta < 0) impactHtml = `<span class="badge owe">You owe ${M.formatPaise(Math.abs(myDelta))}</span>`;

                return `
                  <article class="history-card">
                    <div class="history-top">
                      <div class="transfer-main">
                        <div class="history-icon">${categoryIcon(exp.category)}</div>
                        <div style="min-width:0;">
                          <p class="row-title">${esc(exp.description)}</p>
                          <p class="row-sub">${esc(exp.category)} · Paid by ${exp.paid_by === myId ? 'You' : esc(getMemberName(exp.paid_by))} · ${formatDateDisplay(exp.date)}</p>
                          <p class="field-hint" style="margin:2px 0 0;">${splitLabel} split</p>
                        </div>
                      </div>
                      <div class="row-amount neutral">${M.formatPaise(exp.amount)}</div>
                    </div>

                    <div class="history-footer">
                      ${impactHtml}
                      <div class="history-actions">
                        ${confirming ? `
                          <button type="button" class="btn btn-secondary btn-sm" data-action="cancel-delete-expense">Cancel</button>
                          <button type="button" class="btn btn-danger-soft btn-sm" data-action="confirm-delete-expense" data-expense-id="${esc(exp.id)}">Confirm delete</button>
                        ` : `
                          <button type="button" class="btn btn-secondary btn-sm" style="min-height:34px; padding:5px 10px;" data-action="edit-expense" data-expense-id="${esc(exp.id)}">
                            ${ICONS.edit} Edit
                          </button>
                          <button type="button" class="btn btn-danger-soft btn-sm" style="min-height:34px; padding:5px 10px;" data-action="ask-delete-expense" data-expense-id="${esc(exp.id)}" aria-label="Delete expense">
                            ${ICONS.trash}
                          </button>
                        `}
                      </div>
                    </div>
                  </article>
                `;
              }

              // Payment entry
              const p = entry.data;
              const fromName = p.from_member_id === myId ? 'You' : getMemberName(p.from_member_id);
              const toName = p.to_member_id === myId ? 'you' : getMemberName(p.to_member_id);
              const isPaid = p.status === 'paid';
              const isReceiver = p.to_member_id === myId;
              const confirmingDel = state.confirmDeletePaymentId === p.id;

              return `
                <article class="history-card">
                  <div class="history-top">
                    <div class="transfer-main">
                      <div class="history-icon pay">${ICONS.settle}</div>
                      <div style="min-width:0;">
                        <p class="row-title">${esc(fromName)} paid ${esc(toName)}</p>
                        <p class="row-sub">UPI settlement · ${formatDateDisplay(p.date)}</p>
                      </div>
                    </div>
                    <div class="row-amount ${isPaid ? 'get' : 'neutral'}" style="${isPaid ? '' : 'text-decoration:line-through; color:var(--text-muted);'}">
                      ${M.formatPaise(p.amount)}
                    </div>
                  </div>
                  <div class="history-footer">
                    ${isPaid
                      ? `<span class="badge teal">Paid</span>`
                      : `<span class="badge warn">Disputed · Not received</span>`}
                    <div class="history-actions">
                      ${isPaid && isReceiver ? `
                        <button type="button" class="btn btn-danger-soft btn-sm" style="min-height:34px; padding:5px 10px;" data-action="dispute-payment" data-payment-id="${esc(p.id)}">Not received</button>
                      ` : ''}
                      ${!isPaid && isReceiver ? `
                        <button type="button" class="btn btn-soft btn-sm" style="min-height:34px; padding:5px 10px;" data-action="restore-payment" data-payment-id="${esc(p.id)}">Mark received</button>
                      ` : ''}
                      ${confirmingDel ? `
                        <button type="button" class="btn btn-secondary btn-sm" style="min-height:34px;" data-action="cancel-delete-payment">Cancel</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" style="min-height:34px;" data-action="confirm-delete-payment" data-payment-id="${esc(p.id)}">Delete</button>
                      ` : `
                        <button type="button" class="btn btn-secondary btn-sm" style="min-height:34px; padding:5px 10px;" data-action="ask-delete-payment" data-payment-id="${esc(p.id)}" aria-label="Delete payment">${ICONS.trash}</button>
                      `}
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </main>
      ${renderBottomNav()}
    `;
  }

  // --- MODALS ---
  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (!state.modal) {
      root.innerHTML = '';
      return;
    }

    const m = state.modal;
    let body = '';

    if (m.type === 'switch_member') {
      const me = getMe();
      body = `
        <div class="modal-head">
          <h2 class="modal-title">Switch active flatmate</h2>
          <button type="button" class="icon-btn plain" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
        </div>
        <p class="row-sub" style="margin:0;">View balances and reminders as another flatmate (no passwords needed).</p>
        <div class="stack" style="gap: 8px;">
          ${state.db.members.map((mem) => `
            <button type="button" class="member-pick-btn" style="min-height:52px; ${me && me.id === mem.id ? 'border-color:var(--teal); background:var(--teal-soft);' : ''}" data-action="switch-member-confirm" data-member-id="${esc(mem.id)}">
              <span style="display:flex; align-items:center; gap:10px;">
                <span class="avatar">${esc(initials(mem.name))}</span>
                <span>${esc(mem.name)}</span>
              </span>
              ${me && me.id === mem.id ? `<span class="badge teal">You</span>` : ''}
            </button>
          `).join('')}
        </div>
        <div class="divider"></div>
        <button type="button" class="btn btn-danger-soft btn-sm" data-action="reset-flat" style="align-self:flex-start;">
          Start over / new flat
        </button>
      `;
    } else if (m.type === 'invite') {
      const flat = state.db.flat;
      const link = S.buildInviteLink(flat);
      const waText = `Join our flat "${flat.name}" on Bill Splitter. Open the link and pick your name (no password): ${link}`;
      body = `
        <div class="modal-head">
          <h2 class="modal-title">Invite link</h2>
          <button type="button" class="icon-btn plain" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
        </div>
        <p class="row-sub" style="margin:0;">Anyone opening this link picks their name to join <strong>${esc(flat.name)}</strong>.</p>
        <div class="invite-link-box">${esc(link)}</div>
        <div class="grid-2">
          <button type="button" class="btn btn-secondary" data-action="copy-invite">${ICONS.copy} Copy link</button>
          <a class="btn btn-whatsapp" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">${ICONS.whatsapp} WhatsApp</a>
        </div>
        <p class="field-hint" style="margin:0;">Invite code: <strong>${esc(flat.invite_code)}</strong> · Note: in this local preview, data stays in this browser until Lovable Cloud is connected.</p>
      `;
    } else if (m.type === 'whatsapp') {
      body = `
        <div class="modal-head">
          <h2 class="modal-title">Remind on WhatsApp</h2>
          <button type="button" class="icon-btn plain" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
        </div>
        <p class="row-sub" style="margin:0;">Edit the message before opening WhatsApp.</p>
        <textarea id="whatsapp-msg-input" class="textarea" rows="4">${esc(m.message)}</textarea>
        <div class="grid-2">
          <button type="button" class="btn btn-secondary" data-action="copy-wa-message">${ICONS.copy} Copy text</button>
          <a id="btn-launch-whatsapp" class="btn btn-primary" href="https://wa.me/?text=${encodeURIComponent(m.message)}" target="_blank" rel="noopener">
            ${ICONS.whatsapp} Open WhatsApp
          </a>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="modal-backdrop" data-action="modal-backdrop">
        <div class="modal-sheet" role="dialog" aria-modal="true">
          ${body}
        </div>
      </div>
    `;
  }

  function renderToast() {
    const root = document.getElementById('toast-root');
    if (!root) return;
    if (!state.toast) {
      root.innerHTML = '';
      return;
    }
    const noNav = !['home', 'settle_up', 'history'].includes(state.screen);
    root.innerHTML = `
      <div class="toast ${noNav ? 'no-nav' : ''}" role="status" aria-live="polite">
        <span>${esc(state.toast.message)}</span>
        ${state.toast.actionLabel ? `<button type="button" class="toast-action" data-action="toast-action">${esc(state.toast.actionLabel)}</button>` : ''}
      </div>
    `;
  }

  function render() {
    const app = document.getElementById('app');
    if (!app) return;

    let html = '';
    switch (state.screen) {
      case 'start': html = renderStartScreen(); break;
      case 'invite_share': html = renderInviteShareScreen(); break;
      case 'pick_member': html = renderPickMemberScreen(); break;
      case 'home': html = renderHomeScreen(); break;
      case 'add_expense': html = renderAddExpenseScreen(); break;
      case 'scan_receipt': html = renderScanReceiptScreen(); break;
      case 'settle_up': html = renderSettleUpScreen(); break;
      case 'history': html = renderHistoryScreen(); break;
      default: html = renderHomeScreen();
    }

    app.innerHTML = html;
    renderModal();
    renderToast();
  }

  // --- Clipboard Helper ---
  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
      showToast(successMsg);
    }
  }

  // --- Action Handlers ---
  function handleClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;

    const action = el.dataset.action;

    if (action === 'modal-backdrop') {
      if (e.target === el) {
        state.modal = null;
        renderModal();
      }
      return;
    }

    if (action === 'close-modal') {
      state.modal = null;
      renderModal();
      return;
    }

    if (action === 'toast-action') {
      const fn = state.toast && state.toast.onAction;
      state.toast = null;
      renderToast();
      if (fn) fn();
      return;
    }

    if (action === 'nav') {
      state.screen = el.dataset.screen;
      state.confirmDeleteExpenseId = null;
      state.confirmDeletePaymentId = null;
      render();
      window.scrollTo(0, 0);
      return;
    }

    // Start screen
    if (action === 'add-flatmate') {
      state.startForm.flatmates.push('');
      render();
      const idx = state.startForm.flatmates.length - 1;
      const inp = document.getElementById(`input-flatmate-${idx}`);
      if (inp) inp.focus();
      return;
    }

    if (action === 'remove-flatmate') {
      const idx = Number(el.dataset.idx);
      state.startForm.flatmates.splice(idx, 1);
      render();
      return;
    }

    if (action === 'load-demo') {
      state.db = S.seedDemoFlat();
      state.currentMemberId = S.getCurrentMemberId();
      state.screen = 'home';
      render();
      showToast('Sample flat loaded — switch names anytime at top-right');
      return;
    }

    // Invite & Member pick
    if (action === 'copy-invite') {
      copyText(S.buildInviteLink(state.db.flat), 'Invite link copied');
      return;
    }

    if (action === 'pick-member') {
      const mid = el.dataset.memberId;
      state.currentMemberId = mid;
      S.setCurrentMemberId(mid);
      S.clearInviteFromURL();
      state.screen = 'home';
      render();
      showToast(`Joined as ${getMemberName(mid)}`);
      return;
    }

    if (action === 'open-invite') {
      state.modal = { type: 'invite' };
      renderModal();
      return;
    }

    if (action === 'open-switch-member') {
      state.modal = { type: 'switch_member' };
      renderModal();
      return;
    }

    if (action === 'switch-member-confirm') {
      const mid = el.dataset.memberId;
      state.currentMemberId = mid;
      S.setCurrentMemberId(mid);
      state.modal = null;
      render();
      showToast(`Viewing as ${getMemberName(mid)}`);
      return;
    }

    if (action === 'reset-flat') {
      S.resetAll();
      state.db = S.loadDB();
      state.currentMemberId = null;
      state.modal = null;
      state.startForm = { flatName: '', yourName: '', flatmates: ['', ''], error: '' };
      state.screen = 'start';
      render();
      return;
    }

    // Add / Edit expense
    if (action === 'open-add-expense') {
      resetExpenseForm(null);
      state.screen = 'add_expense';
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === 'cancel-expense') {
      state.screen = (state.expenseForm && state.expenseForm.returnTo) || 'home';
      state.expenseForm = null;
      render();
      return;
    }

    if (action === 'set-category') {
      state.expenseForm.category = el.dataset.category;
      render();
      return;
    }

    if (action === 'set-payer') {
      state.expenseForm.paid_by = el.dataset.memberId;
      render();
      return;
    }

    if (action === 'set-split-type') {
      const next = el.dataset.split;
      state.expenseForm.split_type = next;
      if (next === 'custom') {
        const total = M.rupeesToPaise(state.expenseForm.amountStr);
        const allEmpty = state.db.members.every((m) => !(state.expenseForm.customAmounts[m.id] || '').trim());
        if (total && allEmpty && state.expenseForm.participant_ids.length > 0) {
          const eq = M.splitEqual(total, state.expenseForm.participant_ids);
          for (const s of eq) state.expenseForm.customAmounts[s.member_id] = M.paiseToInput(s.amount);
        }
      }
      render();
      return;
    }

    if (action === 'toggle-participant') {
      const mid = el.dataset.memberId;
      const list = state.expenseForm.participant_ids;
      const idx = list.indexOf(mid);
      if (idx >= 0) {
        if (list.length > 1) list.splice(idx, 1);
      } else {
        list.push(mid);
      }
      render();
      return;
    }

    if (action === 'toggle-all-participants') {
      const me = getMe();
      if (state.expenseForm.participant_ids.length === state.db.members.length) {
        state.expenseForm.participant_ids = me ? [me.id] : [state.db.members[0].id];
      } else {
        state.expenseForm.participant_ids = state.db.members.map((m) => m.id);
      }
      render();
      return;
    }

    if (action === 'fill-equal-custom') {
      const total = M.rupeesToPaise(state.expenseForm.amountStr);
      if (!total) return;
      const eq = M.splitEqual(total, state.db.members.map((m) => m.id));
      for (const s of eq) state.expenseForm.customAmounts[s.member_id] = M.paiseToInput(s.amount);
      render();
      return;
    }

    // Scan receipt
    if (action === 'open-scan') {
      resetScanDraft();
      state.screen = 'scan_receipt';
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === 'back-to-add-expense') {
      if (!state.expenseForm) resetExpenseForm(null);
      state.screen = 'add_expense';
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === 'scan-reset') {
      resetScanDraft();
      render();
      return;
    }

    if (action === 'toggle-paste-box') {
      state.scanDraft.showPasteBox = !state.scanDraft.showPasteBox;
      render();
      return;
    }

    if (action === 'parse-receipt-text') {
      try {
        const parsed = AI.parseReceiptText(state.scanDraft.pasteText);
        applyParsedReceiptToDraft(parsed);
        render();
        window.scrollTo(0, 0);
      } catch (err) {
        state.scanDraft.phase = 'error';
        state.scanDraft.error = err.message || 'Could not parse receipt text.';
        render();
      }
      return;
    }

    if (action === 'load-sample-receipt') {
      const sr = AI.SAMPLE_RECEIPTS.find((s) => s.id === el.dataset.sampleId);
      if (!sr) return;
      const parsed = {
        store: sr.store,
        category: sr.category,
        date: sr.date(),
        items: sr.items.map((it) => ({ ...it })),
        taxFeePaise: sr.taxFeePaise,
        discountPaise: sr.discountPaise,
        totalPaise: sr.totalPaise,
        mode: 'sample_demo',
      };
      applyParsedReceiptToDraft(parsed);
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === 'scan-set-payer') {
      state.scanDraft.paid_by = el.dataset.memberId;
      render();
      return;
    }

    if (action === 'scan-add-item') {
      state.scanDraft.items.push({
        id: `scan_item_${Date.now()}`,
        name: '',
        priceStr: '',
        assigned_member_ids: state.db.members.map((m) => m.id),
        suggestion_source: 'default',
        matched_item_name: null,
      });
      render();
      return;
    }

    if (action === 'scan-remove-item') {
      state.scanDraft.items.splice(Number(el.dataset.idx), 1);
      render();
      return;
    }

    if (action === 'scan-toggle-item-member') {
      const idx = Number(el.dataset.idx);
      const mid = el.dataset.memberId;
      const item = state.scanDraft.items[idx];
      if (!item) return;
      const pos = item.assigned_member_ids.indexOf(mid);
      if (pos >= 0) {
        if (item.assigned_member_ids.length > 1) item.assigned_member_ids.splice(pos, 1);
      } else {
        item.assigned_member_ids.push(mid);
      }
      render();
      return;
    }

    if (action === 'match-computed-total') {
      const { calc } = computeScanSummary();
      state.scanDraft.totalStr = M.paiseToInput(calc.computedTotal);
      render();
      return;
    }

    if (action === 'save-scanned-expense') {
      const { itemsPaise, taxPaise, discPaise, calc } = computeScanSummary();
      const validItems = itemsPaise.filter((it) => it.name.trim() && it.price > 0);
      if (validItems.length === 0 || calc.computedTotal <= 0) {
        showToast('Add at least one item with a price');
        return;
      }
      const me = getMe();
      const res = S.addExpense({
        description: state.scanDraft.store.trim() || 'Receipt expense',
        category: state.scanDraft.category || 'Grocery',
        amount: calc.computedTotal,
        subtotal: calc.itemsTotal,
        tax_fee: taxPaise,
        discount: discPaise,
        date: state.scanDraft.date || S.todayISO(),
        paid_by: state.scanDraft.paid_by || (me && me.id),
        split_type: 'itemized',
        created_by: me ? me.id : state.scanDraft.paid_by,
        items: validItems,
        shares: calc.shares,
      });
      state.db = res.db;
      state.scanDraft = null;
      state.expenseForm = null;
      state.screen = 'home';
      render();
      window.scrollTo(0, 0);
      showToast(`Saved ${M.formatPaise(calc.computedTotal)} receipt split`);
      return;
    }

    // Settle up
    if (action === 'mark-paid') {
      const from = el.dataset.from;
      const to = el.dataset.to;
      const amount = Number(el.dataset.amount);
      const res = S.recordPayment({
        from_member_id: from,
        to_member_id: to,
        amount,
        date: S.todayISO(),
      });
      state.db = res.db;
      const paymentId = res.payment.id;
      render();
      showToast(`Marked ${M.formatPaise(amount)} as paid`, 'Undo', () => {
        state.db = S.deletePayment(paymentId);
        render();
      });
      return;
    }

    if (action === 'open-whatsapp') {
      const debtorName = getMemberName(el.dataset.from);
      const amount = Number(el.dataset.amount);
      const message = M.buildWhatsAppMessage(debtorName, amount);
      state.modal = { type: 'whatsapp', message };
      renderModal();
      return;
    }

    if (action === 'copy-wa-message') {
      const msg = state.modal ? state.modal.message : '';
      copyText(msg, 'Reminder copied');
      return;
    }

    if (action === 'dispute-payment') {
      const res = S.setPaymentStatus(el.dataset.paymentId, 'disputed');
      state.db = res.db;
      render();
      showToast('Marked not received — balance restored');
      return;
    }

    if (action === 'restore-payment') {
      const res = S.setPaymentStatus(el.dataset.paymentId, 'paid');
      state.db = res.db;
      render();
      showToast('Marked as received — balance updated');
      return;
    }

    // History
    if (action === 'set-month') {
      state.historyMonth = el.dataset.month;
      render();
      return;
    }

    if (action === 'edit-expense') {
      const exp = state.db.expenses.find((x) => x.id === el.dataset.expenseId);
      if (!exp) return;
      resetExpenseForm(exp);
      state.screen = 'add_expense';
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === 'ask-delete-expense') {
      state.confirmDeleteExpenseId = el.dataset.expenseId;
      state.confirmDeletePaymentId = null;
      render();
      return;
    }

    if (action === 'cancel-delete-expense') {
      state.confirmDeleteExpenseId = null;
      render();
      return;
    }

    if (action === 'confirm-delete-expense') {
      state.db = S.deleteExpense(el.dataset.expenseId);
      state.confirmDeleteExpenseId = null;
      render();
      showToast('Expense deleted');
      return;
    }

    if (action === 'ask-delete-payment') {
      state.confirmDeletePaymentId = el.dataset.paymentId;
      state.confirmDeleteExpenseId = null;
      render();
      return;
    }

    if (action === 'cancel-delete-payment') {
      state.confirmDeletePaymentId = null;
      render();
      return;
    }

    if (action === 'confirm-delete-payment') {
      state.db = S.deletePayment(el.dataset.paymentId);
      state.confirmDeletePaymentId = null;
      render();
      showToast('Payment deleted');
      return;
    }
  }

  function applyParsedReceiptToDraft(parsed) {
    const withSuggestions = AI.attachSuggestions(parsed, state.db);
    state.scanDraft.phase = 'review';
    state.scanDraft.error = '';
    state.scanDraft.store = withSuggestions.store || 'Receipt expense';
    state.scanDraft.category = withSuggestions.category || 'Grocery';
    state.scanDraft.date = withSuggestions.date || S.todayISO();
    state.scanDraft.totalStr = M.paiseToInput(withSuggestions.totalPaise || 0);
    state.scanDraft.taxFeeStr = M.paiseToInput(withSuggestions.taxFeePaise || 0);
    state.scanDraft.discountStr = M.paiseToInput(withSuggestions.discountPaise || 0);
    state.scanDraft.mode = withSuggestions.mode || 'local_parser';
    state.scanDraft.items = withSuggestions.items.map((it) => ({
      id: it.id,
      name: it.name,
      priceStr: M.paiseToInput(it.price),
      assigned_member_ids: it.assigned_member_ids.slice(),
      suggestion_source: it.suggestion_source,
      matched_item_name: it.matched_item_name,
    }));
  }

  function handleInput(e) {
    const t = e.target;

    // Start form inputs
    if (t.id === 'input-flat-name') { state.startForm.flatName = t.value; return; }
    if (t.id === 'input-your-name') { state.startForm.yourName = t.value; return; }
    if (t.dataset.flatmateIdx !== undefined) {
      state.startForm.flatmates[Number(t.dataset.flatmateIdx)] = t.value;
      return;
    }

    // Expense form inputs (update summary DOM directly without breaking cursor focus)
    if (state.expenseForm) {
      if (t.id === 'exp-amount') {
        state.expenseForm.amountStr = t.value;
        refreshExpenseLiveUI();
        return;
      }
      if (t.id === 'exp-desc') { state.expenseForm.description = t.value; return; }
      if (t.id === 'exp-date') { state.expenseForm.date = t.value; return; }
      if (t.dataset.customMember) {
        state.expenseForm.customAmounts[t.dataset.customMember] = t.value;
        refreshExpenseLiveUI();
        return;
      }
    }

    // Scan receipt inputs
    if (state.scanDraft) {
      if (t.id === 'receipt-paste-text') { state.scanDraft.pasteText = t.value; return; }
      if (t.id === 'scan-store') { state.scanDraft.store = t.value; return; }
      if (t.id === 'scan-date') { state.scanDraft.date = t.value; return; }
      if (t.id === 'scan-total') { state.scanDraft.totalStr = t.value; refreshScanLiveUI(); return; }
      if (t.id === 'scan-tax') { state.scanDraft.taxFeeStr = t.value; refreshScanLiveUI(); return; }
      if (t.id === 'scan-discount') { state.scanDraft.discountStr = t.value; refreshScanLiveUI(); return; }
      if (t.dataset.scanItemName !== undefined) {
        state.scanDraft.items[Number(t.dataset.scanItemName)].name = t.value;
        return;
      }
      if (t.dataset.scanItemPrice !== undefined) {
        state.scanDraft.items[Number(t.dataset.scanItemPrice)].priceStr = t.value;
        refreshScanLiveUI();
        return;
      }
    }

    // WhatsApp modal textarea
    if (t.id === 'whatsapp-msg-input' && state.modal && state.modal.type === 'whatsapp') {
      state.modal.message = t.value;
      const a = document.getElementById('btn-launch-whatsapp');
      if (a) a.href = `https://wa.me/?text=${encodeURIComponent(t.value)}`;
    }
  }

  function refreshExpenseLiveUI() {
    const preview = document.getElementById('split-preview-box');
    const saveBtn = document.getElementById('btn-save-expense');
    const v = computeExpenseFormValidation();
    if (preview) preview.innerHTML = renderSplitPreviewHTML();
    if (saveBtn) saveBtn.disabled = !v.valid;
  }

  function refreshScanLiveUI() {
    const box = document.getElementById('scan-summary-box');
    if (box) box.innerHTML = renderScanSummaryHTML();
  }

  async function handleChange(e) {
    const t = e.target;
    if (t.id === 'receipt-file-input' && t.files && t.files[0]) {
      const file = t.files[0];
      // Clear file input value immediately so we never retain a reference to the photo
      t.value = '';
      state.scanDraft.phase = 'scanning';
      render();

      const res = await AI.scanReceiptPhoto(file);
      if (res.ok && res.result) {
        applyParsedReceiptToDraft(res.result);
      } else {
        state.scanDraft.phase = 'error';
        state.scanDraft.error = res.error || 'Could not scan this receipt photo.';
      }
      render();
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const form = e.target;

    if (form.id === 'create-flat-form') {
      try {
        const res = S.createFlat(
          state.startForm.flatName,
          state.startForm.yourName,
          state.startForm.flatmates
        );
        state.db = res.db;
        state.currentMemberId = res.currentMemberId;
        state.startForm.error = '';
        state.screen = 'invite_share';
        render();
        window.scrollTo(0, 0);
      } catch (err) {
        state.startForm.error = err.message;
        render();
      }
      return;
    }

    if (form.id === 'expense-form') {
      const f = state.expenseForm;
      const v = computeExpenseFormValidation();
      if (!v.valid) {
        f.error = f.split_type === 'custom'
          ? 'Custom amounts must add up to the total before saving.'
          : 'Enter a valid amount and choose at least one person.';
        render();
        return;
      }

      const payload = {
        description: f.description.trim() || f.category,
        category: f.category,
        amount: v.totalPaise,
        date: f.date || S.todayISO(),
        paid_by: f.paid_by,
        split_type: f.split_type,
        shares: v.shares,
        items: f.items || [],
        subtotal: v.totalPaise,
        tax_fee: f.tax_fee || 0,
        discount: f.discount || 0,
      };

      try {
        if (f.editingId) {
          const res = S.updateExpense(f.editingId, payload);
          state.db = res.db;
          state.screen = 'history';
          state.expenseForm = null;
          render();
          showToast('Expense updated');
        } else {
          const res = S.addExpense(payload);
          state.db = res.db;
          state.screen = 'home';
          state.expenseForm = null;
          render();
          showToast(`Added ${M.formatPaise(v.totalPaise)}`);
        }
        window.scrollTo(0, 0);
      } catch (err) {
        f.error = err.message;
        render();
      }
    }
  }

  // --- Wire global listeners ---
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);
  document.addEventListener('submit', handleSubmit);
  window.addEventListener('hashchange', () => {
    const code = S.parseInviteCodeFromURL();
    if (code && state.db.flat && code === state.db.flat.invite_code) {
      state.screen = 'pick_member';
      render();
    }
  });

  // Boot
  initScreen();
  render();
})();
