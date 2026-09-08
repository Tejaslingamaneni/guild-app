-- Allow profile rows without name/age so the stub row can be created at
-- signup, and ProfileSetupScreen fills in the rest.
ALTER TABLE public.profiles
  ALTER COLUMN name DROP NOT NULL,
  ALTER COLUMN age  DROP NOT NULL;
