-- guild_messages: one row per chat message in a guild
create table if not exists public.guild_messages (
  id          uuid primary key default gen_random_uuid(),
  guild_id    uuid not null references public.guilds(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  content     text not null check (char_length(content) between 1 and 2000),
  created_at  timestamptz not null default now()
);

-- Indexes for fast paging
create index if not exists guild_messages_guild_id_created_at_idx
  on public.guild_messages (guild_id, created_at desc);

-- RLS
alter table public.guild_messages enable row level security;

-- Members of the guild can read its messages
create policy "guild members can read messages"
  on public.guild_messages for select
  using (
    exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_messages.guild_id
        and gm.user_id  = auth.uid()
    )
  );

-- Members of the guild can insert messages (only as themselves)
create policy "guild members can insert messages"
  on public.guild_messages for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_messages.guild_id
        and gm.user_id  = auth.uid()
    )
  );

-- Realtime
alter publication supabase_realtime add table public.guild_messages;
