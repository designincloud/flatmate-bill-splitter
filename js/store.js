/**
 * Data Store (matching Lovable Cloud schema: Flat, Member, Expense, Share, Item, Payment)
 * Persists locally via localStorage with a clean API so Supabase / Lovable Cloud can drop in directly.
 * Single-flat v1 design: holds the active flat and the current member picked by this browser.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'flatmate_bill_splitter_v1';
  const MEMBER_KEY = 'flatmate_bill_splitter_me_v1';

  const CATEGORIES = [
    { id: 'Groceries', label: 'Groceries', icon: 'bag' },
    { id: 'Electricity', label: 'Electricity', icon: 'bolt' },
    { id: 'Rent', label: 'Rent', icon: 'home' },
    { id: 'Wi-Fi', label: 'Wi-Fi', icon: 'wifi' },
    { id: 'Food', label: 'Food', icon: 'utensils' },
    { id: 'Cleaning', label: 'Cleaning', icon: 'sparkles' },
    { id: 'Transport', label: 'Transport', icon: 'car' },
    { id: 'Other', label: 'Other', icon: 'tag' },
  ];

  function normalizeCategory(cat) {
    const map = {
      Grocery: 'Groceries',
      'Food order': 'Food',
      Misc: 'Other',
      Laundry: 'Other',
    };
    const mapped = map[cat] || cat;
    return CATEGORIES.some((c) => c.id === mapped) ? mapped : 'Other';
  }

  function uid(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
  }

  function generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function daysAgoISO(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function emptyDB() {
    return {
      flat: null,       // { id, name, invite_code, created_by, created_at }
      members: [],      // { id, flat_id, name, is_manager, created_at }[]
      expenses: [],     // { id, flat_id, description, category, amount, date, paid_by, split_type, created_by, subtotal, tax_fee, discount, created_at }[]
      shares: [],       // { id, expense_id, member_id, amount, percentage? }[]
      items: [],        // { id, expense_id, name, price, assigned_member_ids }[]
      payments: [],     // { id, flat_id, from_member_id, to_member_id, amount, date, status, created_at }[]
      ai_activity: [],  // { id, activity_type, related_expense_id, created_at }[]
    };
  }

  const memoryFallback = {};

  function readStorage(key) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return memoryFallback[key] !== undefined ? memoryFallback[key] : null;
    }
  }

  function writeStorage(key, value) {
    try {
      if (value === null || value === undefined) {
        global.localStorage.removeItem(key);
        delete memoryFallback[key];
      } else {
        global.localStorage.setItem(key, JSON.stringify(value));
      }
      return true;
    } catch {
      if (value === null || value === undefined) delete memoryFallback[key];
      else memoryFallback[key] = value;
      return true;
    }
  }

  function loadDB() {
    const parsed = readStorage(STORAGE_KEY);
    if (!parsed || typeof parsed !== 'object') return emptyDB();
    return {
      flat: parsed.flat || null,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      expenses: Array.isArray(parsed.expenses)
        ? parsed.expenses.map((e) => ({ ...e, category: normalizeCategory(e.category) }))
        : [],
      shares: Array.isArray(parsed.shares) ? parsed.shares : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      ai_activity: Array.isArray(parsed.ai_activity) ? parsed.ai_activity : [],
    };
  }

  function saveDB(db) {
    writeStorage(STORAGE_KEY, db);
  }

  function getCurrentMemberId() {
    try {
      return global.localStorage.getItem(MEMBER_KEY) || memoryFallback[MEMBER_KEY] || null;
    } catch {
      return memoryFallback[MEMBER_KEY] || null;
    }
  }

  function setCurrentMemberId(memberId) {
    try {
      if (!memberId) {
        global.localStorage.removeItem(MEMBER_KEY);
        delete memoryFallback[MEMBER_KEY];
      } else {
        global.localStorage.setItem(MEMBER_KEY, memberId);
      }
    } catch {
      if (!memberId) delete memoryFallback[MEMBER_KEY];
      else memoryFallback[MEMBER_KEY] = memberId;
    }
  }

  /**
   * Create a new flat with your name and flatmates' names.
   * Marks creator as flat manager (created_by).
   * Returns { db, flat, members, currentMemberId }.
   */
  function createFlat(flatName, yourName, flatmateNames) {
    const cleanFlat = String(flatName || '').trim();
    const cleanYou = String(yourName || '').trim();
    const others = (flatmateNames || [])
      .map((n) => String(n || '').trim())
      .filter(Boolean);

    if (!cleanFlat) throw new Error('Please enter a flat name.');
    if (!cleanYou) throw new Error('Please enter your name.');
    if (others.length < 1) throw new Error('Add at least one flatmate to split bills with.');
    if (others.length > 3) throw new Error('MVP supports up to 4 flatmates total.');

    const now = new Date().toISOString();
    const creatorId = uid('mem0');
    const flat = {
      id: uid('flat'),
      name: cleanFlat,
      invite_code: generateInviteCode(),
      created_by: creatorId,
      created_at: now,
    };

    const allNames = [cleanYou, ...others];
    const members = allNames.map((name, idx) => ({
      id: idx === 0 ? creatorId : uid(`mem${idx}`),
      flat_id: flat.id,
      name,
      is_manager: idx === 0,
      created_at: now,
    }));

    const db = emptyDB();
    db.flat = flat;
    db.members = members;
    saveDB(db);
    setCurrentMemberId(members[0].id);

    return { db, flat, members, currentMemberId: members[0].id };
  }

  /**
   * Join an existing flat by validating the invitation code and flatmate name.
   * If the name matches an existing member (case-insensitive), signs into that member.
   * Otherwise adds the user as a new member (up to 4 flatmates).
   */
  function joinFlat(inviteCode, memberName) {
    const code = String(inviteCode || '').trim().toUpperCase();
    const cleanName = String(memberName || '').trim();
    if (!code) throw new Error('Please enter an invitation code.');
    if (!cleanName) throw new Error('Please enter your name.');

    const db = loadDB();
    if (!db.flat) {
      throw new Error('No active flat found for this invitation code. Ask your flatmate to share the invite from this device or create a new flat.');
    }
    if (String(db.flat.invite_code || '').toUpperCase() !== code) {
      throw new Error('Invalid invitation code. Please check the code and try again.');
    }

    const existing = db.members.find((m) => m.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      setCurrentMemberId(existing.id);
      return { db, flat: db.flat, member: existing, currentMemberId: existing.id, joinedAsExisting: true };
    }

    if (db.members.length >= 4) {
      throw new Error('This flat already has 4 members. Select your existing name from the member list instead.');
    }

    const member = {
      id: uid(`mem${db.members.length}`),
      flat_id: db.flat.id,
      name: cleanName,
      is_manager: false,
      created_at: new Date().toISOString(),
    };
    db.members.push(member);
    saveDB(db);
    setCurrentMemberId(member.id);
    return { db, flat: db.flat, member, currentMemberId: member.id, joinedAsExisting: false };
  }

  /**
   * Manually add a flatmate to the active flat (up to 4 members for MVP).
   */
  function addMember(name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Please enter a flatmate name.');
    const db = loadDB();
    if (!db.flat) throw new Error('No flat found.');
    if (db.members.length >= 4) throw new Error('MVP supports up to 4 flatmates per flat.');
    if (db.members.some((m) => m.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`${cleanName} is already in this flat.`);
    }
    const member = {
      id: uid(`mem${db.members.length}`),
      flat_id: db.flat.id,
      name: cleanName,
      is_manager: false,
      created_at: new Date().toISOString(),
    };
    db.members.push(member);
    saveDB(db);
    return { db, member };
  }

  /**
   * Log an AI activity event (optional table).
   */
  function logAIActivity(activityType, relatedExpenseId) {
    const db = loadDB();
    db.ai_activity.push({
      id: uid('ai'),
      activity_type: String(activityType || 'unknown'),
      related_expense_id: relatedExpenseId || null,
      created_at: new Date().toISOString(),
    });
    saveDB(db);
    return db;
  }

  /**
   * Add a new expense with shares and optional itemized receipt items.
   * Never stores any receipt photo.
   */
  function addExpense(payload) {
    const db = loadDB();
    if (!db.flat) throw new Error('No flat found.');

    const now = new Date().toISOString();
    const expenseId = uid('exp');
    const amount = Math.round(payload.amount);
    const shares = (payload.shares || []).map((s) => ({
      id: uid('shr'),
      expense_id: expenseId,
      member_id: s.member_id,
      amount: Math.round(s.amount),
      percentage: s.percentage !== undefined && s.percentage !== null ? Number(s.percentage) : null,
    }));

    const shareSum = shares.reduce((acc, s) => acc + s.amount, 0);
    if (shareSum !== amount) {
      throw new Error(`Shares must add up to total (${shareSum} vs ${amount} paise).`);
    }

    const category = normalizeCategory(payload.category || 'Other');
    const expense = {
      id: expenseId,
      flat_id: db.flat.id,
      description: String(payload.description || '').trim() || category || 'Expense',
      category,
      amount,
      date: payload.date || todayISO(),
      paid_by: payload.paid_by,
      split_type: payload.split_type || 'equal', // 'equal' | 'participants' | 'custom_amount' | 'custom_percent' | 'itemized'
      created_by: payload.created_by || getCurrentMemberId() || payload.paid_by,
      subtotal: payload.subtotal !== undefined ? Math.round(payload.subtotal) : amount,
      tax_fee: payload.tax_fee ? Math.round(payload.tax_fee) : 0,
      discount: payload.discount ? Math.round(payload.discount) : 0,
      created_at: now,
    };

    const items = (payload.items || []).map((it) => ({
      id: uid('itm'),
      expense_id: expenseId,
      name: String(it.name || '').trim(),
      price: Math.round(it.price || 0),
      assigned_member_ids: Array.isArray(it.assigned_member_ids)
        ? it.assigned_member_ids.slice()
        : [],
    }));

    db.expenses.push(expense);
    db.shares.push(...shares);
    if (items.length > 0) db.items.push(...items);
    saveDB(db);
    return { db, expense };
  }

  /**
   * Update an existing expense, replacing its shares and items.
   */
  function updateExpense(expenseId, payload) {
    const db = loadDB();
    const idx = db.expenses.findIndex((e) => e.id === expenseId);
    if (idx === -1) throw new Error('Expense not found.');

    const amount = Math.round(payload.amount);
    const shares = (payload.shares || []).map((s) => ({
      id: uid('shr'),
      expense_id: expenseId,
      member_id: s.member_id,
      amount: Math.round(s.amount),
      percentage: s.percentage !== undefined && s.percentage !== null ? Number(s.percentage) : null,
    }));

    const shareSum = shares.reduce((acc, s) => acc + s.amount, 0);
    if (shareSum !== amount) {
      throw new Error('Shares must add up to total before saving.');
    }

    const existing = db.expenses[idx];
    const category = normalizeCategory(payload.category || existing.category);
    const updated = {
      ...existing,
      description: String(payload.description || '').trim() || category || 'Expense',
      category,
      amount,
      date: payload.date || existing.date,
      paid_by: payload.paid_by || existing.paid_by,
      split_type: payload.split_type || existing.split_type,
      subtotal: payload.subtotal !== undefined ? Math.round(payload.subtotal) : amount,
      tax_fee: payload.tax_fee ? Math.round(payload.tax_fee) : 0,
      discount: payload.discount ? Math.round(payload.discount) : 0,
    };

    const items = (payload.items || []).map((it) => ({
      id: uid('itm'),
      expense_id: expenseId,
      name: String(it.name || '').trim(),
      price: Math.round(it.price || 0),
      assigned_member_ids: Array.isArray(it.assigned_member_ids)
        ? it.assigned_member_ids.slice()
        : [],
    }));

    db.expenses[idx] = updated;
    db.shares = db.shares.filter((s) => s.expense_id !== expenseId).concat(shares);
    db.items = db.items.filter((it) => it.expense_id !== expenseId).concat(items);
    saveDB(db);
    return { db, expense: updated };
  }

  /**
   * Delete an expense along with its shares and items.
   */
  function deleteExpense(expenseId) {
    const db = loadDB();
    db.expenses = db.expenses.filter((e) => e.id !== expenseId);
    db.shares = db.shares.filter((s) => s.expense_id !== expenseId);
    db.items = db.items.filter((it) => it.expense_id !== expenseId);
    saveDB(db);
    return db;
  }

  /**
   * Record a UPI settlement payment made outside the app.
   */
  function recordPayment({ from_member_id, to_member_id, amount, date }) {
    const db = loadDB();
    if (!db.flat) throw new Error('No flat found.');
    const payment = {
      id: uid('pay'),
      flat_id: db.flat.id,
      from_member_id,
      to_member_id,
      amount: Math.round(amount),
      date: date || todayISO(),
      status: 'paid',
      created_at: new Date().toISOString(),
    };
    db.payments.push(payment);
    saveDB(db);
    return { db, payment };
  }

  /**
   * Toggle a payment's status ('paid' <-> 'disputed').
   * Marking 'disputed' ("Not received") immediately restores the balance.
   */
  function setPaymentStatus(paymentId, status) {
    const db = loadDB();
    const p = db.payments.find((x) => x.id === paymentId);
    if (!p) throw new Error('Payment not found.');
    p.status = status === 'disputed' ? 'disputed' : 'paid';
    saveDB(db);
    return { db, payment: p };
  }

  function deletePayment(paymentId) {
    const db = loadDB();
    db.payments = db.payments.filter((x) => x.id !== paymentId);
    saveDB(db);
    return db;
  }

  /**
   * Seed a realistic Indian flat demo (4 flatmates, realistic bills & item history)
   * so someone exploring the app can immediately experience balances, receipt item suggestions,
   * History filtering, and Settle up / WhatsApp reminders.
   */
  function seedDemoFlat() {
    const now = new Date().toISOString();
    const flat = {
      id: 'flat_demo_indiranagar',
      name: 'Indiranagar 3BHK',
      invite_code: 'IND402',
      created_at: now,
    };

    const members = [
      { id: 'mem_priya', flat_id: flat.id, name: 'Priya', created_at: now },
      { id: 'mem_rahul', flat_id: flat.id, name: 'Rahul', created_at: now },
      { id: 'mem_aarav', flat_id: flat.id, name: 'Aarav', created_at: now },
      { id: 'mem_meera', flat_id: flat.id, name: 'Meera', created_at: now },
    ];

    const allIds = members.map((m) => m.id);
    const db = {
      flat,
      members,
      expenses: [],
      shares: [],
      items: [],
      payments: [],
    };
    saveDB(db);
    setCurrentMemberId('mem_priya');

    // 1. Electricity bill (paid by Rahul, equal split)
    addExpense({
      description: 'BESCOM Electricity Bill',
      category: 'Electricity',
      amount: 240000, // ₹2,400
      date: daysAgoISO(12),
      paid_by: 'mem_rahul',
      split_type: 'equal',
      created_by: 'mem_rahul',
      shares: global.MoneyEngine.splitEqual(240000, allIds),
    });

    // 2. Wi-Fi (paid by Priya, equal split)
    addExpense({
      description: 'ACT Fibernet Wi-Fi',
      category: 'Wi-Fi',
      amount: 118000, // ₹1,180
      date: daysAgoISO(9),
      paid_by: 'mem_priya',
      split_type: 'equal',
      created_by: 'mem_priya',
      shares: global.MoneyEngine.splitEqual(118000, allIds),
    });

    // 3. Past itemized grocery order (creates flat history for AI item suggestions!)
    const gItems = [
      { name: 'Amul Taaza Milk 1L', price: 14000, assigned_member_ids: ['mem_priya', 'mem_meera'] },
      { name: 'Farm Fresh Eggs 12pc', price: 11000, assigned_member_ids: ['mem_rahul', 'mem_aarav'] },
      { name: 'Malai Paneer 200g', price: 9500, assigned_member_ids: ['mem_priya', 'mem_meera'] },
      { name: 'Aashirvaad Atta 5kg', price: 24500, assigned_member_ids: allIds },
      { name: 'Tata Salt & Cooking Oil', price: 21000, assigned_member_ids: allIds },
      { name: 'Chicken Breast 500g', price: 18000, assigned_member_ids: ['mem_rahul', 'mem_aarav'] },
    ];
    const gCalc = global.MoneyEngine.calculateItemizedShares(gItems, 4000, 2000, allIds);
    addExpense({
      description: 'Blinkit Weekly Groceries',
      category: 'Grocery',
      amount: gCalc.computedTotal, // ₹1,000
      subtotal: gCalc.itemsTotal,
      tax_fee: 4000,
      discount: 2000,
      date: daysAgoISO(5),
      paid_by: 'mem_priya',
      split_type: 'itemized',
      created_by: 'mem_priya',
      items: gItems,
      shares: gCalc.shares,
    });

    // 4. Cleaning maid / Urban Company (paid by Meera, equal)
    addExpense({
      description: 'House cleaning & supplies',
      category: 'Cleaning',
      amount: 100000, // ₹1,000
      date: daysAgoISO(3),
      paid_by: 'mem_meera',
      split_type: 'equal',
      created_by: 'mem_meera',
      shares: global.MoneyEngine.splitEqual(100000, allIds),
    });

    // 5. Previous month laundry expense (for testing month filter in History!)
    const prevDate = new Date();
    prevDate.setMonth(prevDate.getMonth() - 1);
    const prevISO = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-18`;
    addExpense({
      description: 'Tumbledry Laundry Pickup',
      category: 'Laundry',
      amount: 45000, // ₹450
      date: prevISO,
      paid_by: 'mem_aarav',
      split_type: 'equal',
      created_by: 'mem_aarav',
      shares: global.MoneyEngine.splitEqual(45000, allIds),
    });

    // 6. One settled payment from last month (so History & Settle up show real payment history)
    recordPayment({
      from_member_id: 'mem_aarav',
      to_member_id: 'mem_priya',
      amount: 20000, // ₹200
      date: daysAgoISO(2),
    });

    return loadDB();
  }

  function buildInviteLink(flat) {
    if (!flat) return '';
    try {
      const base = global.location.href.split('#')[0].split('?')[0];
      return `${base}#invite=${encodeURIComponent(flat.invite_code)}`;
    } catch {
      return `?invite=${encodeURIComponent(flat.invite_code)}`;
    }
  }

  function parseInviteCodeFromURL() {
    try {
      const hash = global.location.hash || '';
      const hm = hash.match(/invite=([A-Za-z0-9_-]+)/);
      if (hm) return decodeURIComponent(hm[1]).toUpperCase();
      const params = new URLSearchParams(global.location.search || '');
      const q = params.get('invite');
      return q ? q.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  }

  function clearInviteFromURL() {
    try {
      if (global.history && global.history.replaceState) {
        global.history.replaceState(null, '', global.location.pathname + global.location.search);
      } else {
        global.location.hash = '';
      }
    } catch {
      // ignore
    }
  }

  function resetAll() {
    writeStorage(STORAGE_KEY, null);
    setCurrentMemberId(null);
  }

  const FlatStore = {
    CATEGORIES,
    normalizeCategory,
    todayISO,
    loadDB,
    saveDB,
    getCurrentMemberId,
    setCurrentMemberId,
    createFlat,
    joinFlat,
    addMember,
    logAIActivity,
    addExpense,
    updateExpense,
    deleteExpense,
    recordPayment,
    setPaymentStatus,
    deletePayment,
    seedDemoFlat,
    buildInviteLink,
    parseInviteCodeFromURL,
    clearInviteFromURL,
    resetAll,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FlatStore;
  } else {
    global.FlatStore = FlatStore;
  }
})(typeof window !== 'undefined' ? window : globalThis);
