const assert = require('assert');

// Mock localStorage in Node for FlatStore testing
const storeMap = {};
global.localStorage = {
  getItem: (k) => (k in storeMap ? storeMap[k] : null),
  setItem: (k, v) => { storeMap[k] = String(v); },
  removeItem: (k) => { delete storeMap[k]; },
};

const M = require('../js/money');
global.MoneyEngine = M;
const S = require('../js/store');

console.log('Running FlatMate – Bill Splitter verification suite...\n');

// Setup: Create flat with 4 members (Rahul, Amit, Priya, Neha)
const created = S.createFlat('Koramangala 3BHK', 'Rahul', ['Amit', 'Priya', 'Neha']);
assert.strictEqual(created.members.length, 4);
const [rahul, amit, priya, neha] = created.members;
const allIds = created.members.map((m) => m.id);
assert.strictEqual(created.flat.created_by, rahul.id);
assert.strictEqual(rahul.is_manager, true);

// Scenario 1: Four flatmates share a ₹1,200 expense equally
const eqShares = M.splitEqual(120000, allIds);
assert.strictEqual(eqShares.length, 4);
assert(eqShares.every((s) => s.amount === 30000));
S.addExpense({
  description: 'Groceries',
  category: 'Groceries',
  amount: 120000,
  paid_by: rahul.id,
  split_type: 'equal',
  shares: eqShares,
});
let db = S.loadDB();
let stats = M.calculateBalances(db.members, db.expenses, db.shares, db.payments);
assert.strictEqual(stats[rahul.id].net, 90000);
assert.strictEqual(stats[amit.id].net, -30000);
assert.strictEqual(stats[priya.id].net, -30000);
assert.strictEqual(stats[neha.id].net, -30000);
console.log('✓ Scenario 1: Equal split ₹1,200 among 4 flatmates = ₹300 each');

// Scenario 2: Three out of four flatmates share a ₹900 expense
const partShares = M.splitEqual(90000, [rahul.id, amit.id, priya.id]);
assert.strictEqual(partShares.length, 3);
assert(partShares.every((s) => s.amount === 30000));
S.addExpense({
  description: 'Shared Dinner',
  category: 'Food',
  amount: 90000,
  paid_by: rahul.id,
  split_type: 'participants',
  shares: partShares,
});
db = S.loadDB();
stats = M.calculateBalances(db.members, db.expenses, db.shares, db.payments);
assert.strictEqual(stats[rahul.id].net, 150000); // +900 + 600
assert.strictEqual(stats[amit.id].net, -60000);
assert.strictEqual(stats[priya.id].net, -60000);
assert.strictEqual(stats[neha.id].net, -30000); // excluded from ₹900
console.log('✓ Scenario 2: Split by participants ₹900 among 3 flatmates (4th excluded)');

// Scenario 3: Custom amount split across four flatmates
const customAmtCheck = M.validateCustomAmounts(100000, [
  { member_id: rahul.id, amount: 40000 },
  { member_id: amit.id, amount: 30000 },
  { member_id: priya.id, amount: 20000 },
  { member_id: neha.id, amount: 10000 },
]);
assert.strictEqual(customAmtCheck.valid, true);
S.addExpense({
  description: 'Custom Electricity',
  category: 'Electricity',
  amount: 100000,
  paid_by: amit.id,
  split_type: 'custom_amount',
  shares: customAmtCheck.shares,
});
console.log('✓ Scenario 3: Custom amount split across 4 flatmates');

// Scenario 4: Custom percentage split totalling 100% (with rounding remainder)
const pctCheck = M.splitByPercentage(10000, [ // ₹100.00
  { member_id: rahul.id, percentage: 33.33 },
  { member_id: amit.id, percentage: 33.33 },
  { member_id: priya.id, percentage: 33.34 },
]);
assert.strictEqual(pctCheck.valid, true);
assert.strictEqual(pctCheck.shares.reduce((s, x) => s + x.amount, 0), 10000);
S.addExpense({
  description: 'Wi-Fi',
  category: 'Wi-Fi',
  amount: 10000,
  paid_by: priya.id,
  split_type: 'custom_percent',
  shares: pctCheck.shares,
});
console.log('✓ Scenario 4: Custom percentage split totalling 100% with deterministic rounding');

// Scenario 5: One person pays multiple expenses (Rahul paid 2)
db = S.loadDB();
const rahulExpenses = db.expenses.filter((e) => e.paid_by === rahul.id);
assert.strictEqual(rahulExpenses.length, 2);
console.log('✓ Scenario 5: One person paying multiple expenses tracked accurately');

// Scenario 6: Two flatmates settle their outstanding balances
stats = M.calculateBalances(db.members, db.expenses, db.shares, db.payments);
const sumNetBefore = Object.values(stats).reduce((s, x) => s + x.net, 0);
assert.strictEqual(sumNetBefore, 0, 'Net balances must always sum to 0');
const transfersBefore = M.simplifyDebts(stats);
assert(transfersBefore.length > 0);
const firstTransfer = transfersBefore[0];
S.recordPayment({
  from_member_id: firstTransfer.from_member_id,
  to_member_id: firstTransfer.to_member_id,
  amount: firstTransfer.amount,
  date: S.todayISO(),
});
db = S.loadDB();
stats = M.calculateBalances(db.members, db.expenses, db.shares, db.payments);
const sumNetAfter = Object.values(stats).reduce((s, x) => s + x.net, 0);
assert.strictEqual(sumNetAfter, 0, 'Net balances must still sum to 0 after settlement');
console.log('✓ Scenario 6: Settlement updates balances consistently without drift');

// Scenario 7 & 8: Expense history reflects newly added expenses & dashboard balances update immediately
assert.strictEqual(db.expenses.length, 4);
console.log('✓ Scenario 7 & 8: Expense history & dashboard balances reflect all updates immediately');

// Scenario 9: Invalid expense allocation is rejected
const invalidAmt = M.validateCustomAmounts(50000, [
  { member_id: rahul.id, amount: 20000 },
  { member_id: amit.id, amount: 20000 },
]);
assert.strictEqual(invalidAmt.valid, false);
const invalidPct = M.splitByPercentage(50000, [
  { member_id: rahul.id, percentage: 50 },
  { member_id: amit.id, percentage: 40 },
]);
assert.strictEqual(invalidPct.valid, false);
assert.throws(() => {
  S.addExpense({
    description: 'Invalid',
    category: 'Other',
    amount: 50000,
    paid_by: rahul.id,
    shares: [{ member_id: rahul.id, amount: 40000 }],
  });
});
console.log('✓ Scenario 9: Invalid expense allocations (amounts & percentages) rejected');

// Scenario 10: Data remains available after refreshing (re-reading from storage)
const reloaded = S.loadDB();
assert.strictEqual(reloaded.flat.name, 'Koramangala 3BHK');
assert.strictEqual(reloaded.expenses.length, 4);
assert.strictEqual(reloaded.payments.length, 1);
console.log('✓ Scenario 10: Data persists across reload');

// Join flat validation test
assert.throws(() => S.joinFlat('WRONGCODE', 'Vikram'));
const joined = S.joinFlat(reloaded.flat.invite_code, 'Priya');
assert.strictEqual(joined.member.id, priya.id);
console.log('✓ Invite code validation & joining existing flat works');

console.log('\nAll verification checks passed!');
