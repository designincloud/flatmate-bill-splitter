-- Bill Splitter for flatmates — Database Schema (Lovable Cloud / Supabase / Postgres)
-- Stores all monetary values as whole integer paise (BIGINT).
-- Receipt photos are NEVER stored in the database or storage buckets.

CREATE TABLE flats (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Rent', 'Electricity', 'Grocery', 'Food order', 'Wi-Fi', 'Laundry', 'Cleaning', 'Misc')
  ),
  amount BIGINT NOT NULL CHECK (amount > 0), -- integer paise
  subtotal BIGINT,                           -- integer paise (optional for itemized receipts)
  tax_fee BIGINT NOT NULL DEFAULT 0,         -- integer paise
  discount BIGINT NOT NULL DEFAULT 0,        -- integer paise
  date DATE NOT NULL,
  paid_by TEXT NOT NULL REFERENCES members(id),
  split_type TEXT NOT NULL CHECK (split_type IN ('equal', 'custom', 'itemized')),
  created_by TEXT REFERENCES members(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE shares (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id),
  amount BIGINT NOT NULL -- integer paise; SUM(amount) per expense_id MUST equal expenses.amount
);

CREATE TABLE items (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price BIGINT NOT NULL CHECK (price >= 0), -- integer paise
  assigned_member_ids TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  from_member_id TEXT NOT NULL REFERENCES members(id),
  to_member_id TEXT NOT NULL REFERENCES members(id),
  amount BIGINT NOT NULL CHECK (amount > 0), -- integer paise
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid', 'disputed')) DEFAULT 'paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_members_flat ON members(flat_id);
CREATE INDEX idx_expenses_flat_date ON expenses(flat_id, date DESC);
CREATE INDEX idx_shares_expense ON shares(expense_id);
CREATE INDEX idx_items_expense ON items(expense_id);
CREATE INDEX idx_payments_flat_date ON payments(flat_id, date DESC);
