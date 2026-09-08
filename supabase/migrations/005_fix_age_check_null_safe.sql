-- The original CHECK on age doesn't need changing — PostgreSQL CHECK constraints
-- treat NULL as "unknown" (not FALSE), so NULL passes. But drop and re-add it
-- explicitly as NULL-safe for clarity and to match the nullable migration.
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_age_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_age_check
  CHECK (age IS NULL OR (age >= 13 AND age <= 120));
