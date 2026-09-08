-- ─────────────────────────────────────────────────────────────────────────────
-- 001_initial_schema.sql
-- Guild app — full schema, RLS policies, triggers, realtime
-- ─────────────────────────────────────────────────────────────────────────────

-- Extensions
create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────────────────────

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text        not null,
  age         integer     not null check (age >= 13 and age <= 120),
  location    text        not null default '',
  photo_url   text,
  verified    boolean     not null default false,
  created_at  timestamptz not null default now()
);

create table public.guilds (
  id           uuid        primary key default gen_random_uuid(),
  name         text        not null,
  color_hex    text        not null default '#2d7a4f',
  created_by   uuid        not null references public.profiles(id) on delete set null,
  member_count integer     not null default 0,
  created_at   timestamptz not null default now()
);

create table public.guild_members (
  guild_id    uuid        not null references public.guilds(id) on delete cascade,
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (guild_id, user_id)
);

create table public.quests (
  id            uuid        primary key default gen_random_uuid(),
  guild_id      uuid        not null references public.guilds(id) on delete cascade,
  title         text        not null,
  scheduled_at  timestamptz not null,
  location      text        not null default '',
  is_trial      boolean     not null default false,
  created_at    timestamptz not null default now()
);

create table public.quest_members (
  quest_id    uuid        not null references public.quests(id) on delete cascade,
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  status      text        not null default 'joined',
  joined_at   timestamptz not null default now(),
  primary key (quest_id, user_id)
);

create table public.passions (
  id     uuid primary key default gen_random_uuid(),
  label  text not null,
  constraint passions_label_unique unique (lower(label))
);

create table public.profile_passions (
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  passion_id  uuid not null references public.passions(id) on delete cascade,
  primary key (profile_id, passion_id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────────────────────

create index on public.guild_members (user_id);
create index on public.quest_members (user_id);
create index on public.quests (guild_id);
create index on public.quests (scheduled_at);
create index on public.profile_passions (profile_id);
create index on public.passions (lower(label));

-- ─────────────────────────────────────────────────────────────────────────────
-- member_count trigger
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.update_guild_member_count()
returns trigger language plpgsql security definer as $$
begin
  if (tg_op = 'INSERT') then
    update public.guilds set member_count = member_count + 1 where id = new.guild_id;
  elsif (tg_op = 'DELETE') then
    update public.guilds set member_count = greatest(0, member_count - 1) where id = old.guild_id;
  end if;
  return null;
end;
$$;

create trigger trg_guild_member_count
after insert or delete on public.guild_members
for each row execute function public.update_guild_member_count();

-- ─────────────────────────────────────────────────────────────────────────────
-- Admin helper: verify a user (restricted to service_role)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.verify_user(target_user_id uuid)
returns void language plpgsql security definer as $$
begin
  -- Only callable by service_role (anon / authenticated are blocked by RLS
  -- on profiles; this function bypasses RLS via security definer, but we
  -- add an explicit check so it cannot be called from client SDKs.)
  if current_role not in ('service_role', 'postgres') then
    raise exception 'verify_user: insufficient privilege';
  end if;
  update public.profiles set verified = true where id = target_user_id;
end;
$$;

-- Revoke from public so only service_role can invoke it
revoke execute on function public.verify_user(uuid) from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Row-Level Security
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles       enable row level security;
alter table public.guilds          enable row level security;
alter table public.guild_members   enable row level security;
alter table public.quests          enable row level security;
alter table public.quest_members   enable row level security;
alter table public.passions        enable row level security;
alter table public.profile_passions enable row level security;

-- ── profiles ─────────────────────────────────────────────────────────────────
-- Anyone logged in can read any profile (needed for guild member lists, etc.)
create policy "profiles: authenticated read"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles: own insert"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles: own update"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: own delete"
  on public.profiles for delete
  to authenticated
  using (id = auth.uid());

-- ── guilds ───────────────────────────────────────────────────────────────────
-- All authenticated users can read guilds (browse/join flow requires it)
create policy "guilds: authenticated read"
  on public.guilds for select
  to authenticated
  using (true);

-- Any authenticated user can create a guild
create policy "guilds: authenticated insert"
  on public.guilds for insert
  to authenticated
  with check (created_by = auth.uid());

-- Only the creator can update or delete their guild
create policy "guilds: creator update"
  on public.guilds for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "guilds: creator delete"
  on public.guilds for delete
  to authenticated
  using (created_by = auth.uid());

-- ── guild_members ─────────────────────────────────────────────────────────────
create policy "guild_members: authenticated read"
  on public.guild_members for select
  to authenticated
  using (true);

create policy "guild_members: own insert"
  on public.guild_members for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "guild_members: own delete"
  on public.guild_members for delete
  to authenticated
  using (user_id = auth.uid());

-- ── quests ────────────────────────────────────────────────────────────────────
create policy "quests: authenticated read"
  on public.quests for select
  to authenticated
  using (true);

-- Guild creator or any member can create quests for their guild
create policy "quests: guild member insert"
  on public.quests for insert
  to authenticated
  with check (
    exists (
      select 1 from public.guild_members
      where guild_id = quests.guild_id and user_id = auth.uid()
    )
  );

create policy "quests: guild member update"
  on public.quests for update
  to authenticated
  using (
    exists (
      select 1 from public.guild_members
      where guild_id = quests.guild_id and user_id = auth.uid()
    )
  );

create policy "quests: guild member delete"
  on public.quests for delete
  to authenticated
  using (
    exists (
      select 1 from public.guild_members
      where guild_id = quests.guild_id and user_id = auth.uid()
    )
  );

-- ── quest_members ─────────────────────────────────────────────────────────────
create policy "quest_members: authenticated read"
  on public.quest_members for select
  to authenticated
  using (true);

create policy "quest_members: own insert"
  on public.quest_members for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "quest_members: own update"
  on public.quest_members for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "quest_members: own delete"
  on public.quest_members for delete
  to authenticated
  using (user_id = auth.uid());

-- ── passions ──────────────────────────────────────────────────────────────────
-- Passions are a shared lookup table; anyone can read
create policy "passions: authenticated read"
  on public.passions for select
  to authenticated
  using (true);

-- Any authenticated user can create a new passion label
create policy "passions: authenticated insert"
  on public.passions for insert
  to authenticated
  with check (true);

-- ── profile_passions ──────────────────────────────────────────────────────────
create policy "profile_passions: authenticated read"
  on public.profile_passions for select
  to authenticated
  using (true);

create policy "profile_passions: own insert"
  on public.profile_passions for insert
  to authenticated
  with check (profile_id = auth.uid());

create policy "profile_passions: own delete"
  on public.profile_passions for delete
  to authenticated
  using (profile_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- Realtime
-- ─────────────────────────────────────────────────────────────────────────────

alter publication supabase_realtime add table public.guilds;
alter publication supabase_realtime add table public.quests;
