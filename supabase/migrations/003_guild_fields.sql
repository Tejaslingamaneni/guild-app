-- Add optional metadata columns to guilds
ALTER TABLE public.guilds
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS category    text,
  ADD COLUMN IF NOT EXISTS is_private  boolean NOT NULL DEFAULT false;
