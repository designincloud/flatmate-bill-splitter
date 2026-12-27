-- FlatMate – Bill Splitter Database Schema (Supabase / PostgreSQL)
-- Stores all monetary values as whole integer paise (BIGINT) to prevent floating-point rounding drift.
-- Receipt photos are NEVER stored in the database or storage buckets.

CREATE TABLE flats (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE flatmates (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_manager BOOLEAN NOT NULL DEFAULT FALSE,
  join_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Groceries', 'Electricity', 'Rent', 'Wi-Fi', 'Food', 'Cleaning', 'Transport', 'Other')
  ),
  total_amount BIGINT NOT NULL CHECK (total_amount > 0), -- integer paise
  paid_by TEXT NOT NULL REFERENCES flatmates(id),
  split_method TEXT NOT NULL CHECK (split_method IN ('equal', 'participants', 'custom_amount', 'custom_percent', 'itemized')),
  expense_date DATE NOT NULL,
  created_by TEXT REFERENCES flatmates(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE expense_participants (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  flatmate_id TEXT NOT NULL REFERENCES flatmates(id),
  individual_share BIGINT NOT NULL, -- integer paise; SUM(individual_share) per expense_id MUST equal expenses.total_amount
  percentage NUMERIC(5, 2)
);

CREATE TABLE settlements (
  id TEXT PRIMARY KEY,
  flat_id TEXT NOT NULL REFERENCES flats(id) ON DELETE CASCADE,
  paid_by TEXT NOT NULL REFERENCES flatmates(id),
  paid_to TEXT NOT NULL REFERENCES flatmates(id),
  amount BIGINT NOT NULL CHECK (amount > 0), -- integer paise
  settlement_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid', 'disputed')) DEFAULT 'paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ai_activity (
  id TEXT PRIMARY KEY,
  flat_id TEXT REFERENCES flats(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  related_expense_id TEXT REFERENCES expenses(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_flatmates_flat ON flatmates(flat_id);
CREATE INDEX idx_expenses_flat_date ON expenses(flat_id, expense_date DESC);
CREATE INDEX idx_participants_expense ON expense_participants(expense_id);
CREATE INDEX idx_settlements_flat_date ON settlements(flat_id, settlement_date DESC);
CREATE INDEX idx_ai_activity_flat ON ai_activity(flat_id, created_at DESC);
