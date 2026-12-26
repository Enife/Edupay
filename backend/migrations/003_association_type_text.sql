-- Allow custom association types (e.g. DEPARTMENT, FACULTY, SUG, HALL, CLUB)
ALTER TABLE associations
  ALTER COLUMN type TYPE TEXT USING type::TEXT;
