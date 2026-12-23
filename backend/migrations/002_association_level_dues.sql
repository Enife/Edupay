-- Per-level dues schedule for each association (e.g., NACOSS 100L-400L, NUESA 100L-500L).
-- All monetary amounts remain strictly BIGINT integers in Kobo.

CREATE TABLE IF NOT EXISTS association_level_dues (
  id BIGSERIAL PRIMARY KEY,
  association_id TEXT NOT NULL REFERENCES associations (id) ON DELETE CASCADE,
  level student_level NOT NULL,
  dues_amount_kobo BIGINT NOT NULL CHECK (dues_amount_kobo > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_association_level_dues UNIQUE (association_id, level)
);

CREATE INDEX IF NOT EXISTS idx_association_level_dues_assoc
  ON association_level_dues (association_id);

-- Backfill any existing associations that don't yet have per-level rows.
-- Default to 100L-400L for DEPARTMENT associations and 100L-500L for FACULTY/SUG.
INSERT INTO association_level_dues (association_id, level, dues_amount_kobo)
SELECT a.id, lvl.level::student_level, a.dues_amount_kobo
FROM associations a
CROSS JOIN LATERAL (
  SELECT unnest(
    CASE
      WHEN a.type = 'DEPARTMENT' THEN ARRAY['100L', '200L', '300L', '400L']
      ELSE ARRAY['100L', '200L', '300L', '400L', '500L']
    END
  ) AS level
) lvl
ON CONFLICT (association_id, level) DO NOTHING;
