-- EduPay Initial Schema (PostgreSQL)
-- All monetary amounts are stored strictly as BIGINT integers in Kobo (100 kobo = ₦1).

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ENUM types
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'EXECUTIVE');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'association_type') THEN
    CREATE TYPE association_type AS ENUM ('SUG', 'FACULTY', 'DEPARTMENT');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'student_level') THEN
    CREATE TYPE student_level AS ENUM ('100L', '200L', '300L', '400L', '500L');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transaction_status') THEN
    CREATE TYPE transaction_status AS ENUM ('PENDING', 'SUCCESS', 'FAILED');
  END IF;
END $$;

-- Associations (connected Bachs accounts for direct Split Pay settlement)
CREATE TABLE IF NOT EXISTS associations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type association_type NOT NULL,
  dues_amount_kobo BIGINT NOT NULL CHECK (dues_amount_kobo > 0),
  platform_fee_kobo BIGINT NOT NULL CHECK (platform_fee_kobo >= 0),
  academic_session TEXT NOT NULL,
  bank_code TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL CHECK (account_number ~ '^\d{10}$'),
  account_name TEXT NOT NULL,
  bachs_account_id TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_associations_active
  ON associations (is_active);

-- Portal users (SUPER_ADMIN and association-scoped EXECUTIVE)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  association_id TEXT REFERENCES associations (id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_executive_has_association CHECK (
    (role = 'EXECUTIVE' AND association_id IS NOT NULL) OR
    (role = 'SUPER_ADMIN')
  )
);

CREATE INDEX IF NOT EXISTS idx_users_role
  ON users (role);

-- Transactions ledger (Kobo-safe BIGINT amounts + JSONB gateway_response)
CREATE TABLE IF NOT EXISTS transactions (
  id BIGSERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  bachs_checkout_id TEXT UNIQUE,
  status transaction_status NOT NULL DEFAULT 'PENDING',
  institution_name TEXT,
  academic_session TEXT NOT NULL,
  student_matric_no TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  student_level student_level NOT NULL,
  association_id TEXT NOT NULL REFERENCES associations (id) ON DELETE RESTRICT,
  dues_amount_kobo BIGINT NOT NULL CHECK (dues_amount_kobo > 0),
  platform_fee_kobo BIGINT NOT NULL CHECK (platform_fee_kobo >= 0),
  gateway_fee_kobo BIGINT NOT NULL CHECK (gateway_fee_kobo >= 0),
  total_paid_kobo BIGINT NOT NULL CHECK (total_paid_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  gateway_response JSONB,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_total_equals_sum CHECK (
    total_paid_kobo = dues_amount_kobo + platform_fee_kobo + gateway_fee_kobo
  )
);

CREATE INDEX IF NOT EXISTS idx_transactions_student_matric_no
  ON transactions (student_matric_no);

CREATE INDEX IF NOT EXISTS idx_transactions_academic_session
  ON transactions (academic_session);

CREATE INDEX IF NOT EXISTS idx_transactions_assoc_session_status
  ON transactions (association_id, academic_session, status);

CREATE INDEX IF NOT EXISTS idx_transactions_status_paid_at
  ON transactions (status, paid_at DESC);
