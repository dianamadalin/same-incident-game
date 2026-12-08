-- Same Incident? workshop schema
-- Run this once in the Supabase SQL editor (new project → SQL → paste → Run).
-- Re-running updates functions, policies, and triggers. It does not drop session data.
--
-- The anon key can create rooms, join them, and cast one vote per round.
-- The host key lives only in session_hosts, which the API cannot read.
-- Vote rows stay unreadable until the host closes that round.

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  phase text not null default 'lobby',
  round text not null default 'A',
  participant_count integer not null default 0,
  submission_count integer not null default 0,
  locked_rounds text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint sessions_phase_check check (
    phase in ('lobby', 'staged', 'voting', 'closed', 'ai_voting', 'ai_closed', 'revealed', 'summary')
  ),
  constraint sessions_round_check check (round in ('A', 'B', 'C', 'D', 'summary'))
);

create table if not exists public.session_hosts (
  session_id uuid primary key references public.sessions (id) on delete cascade,
  host_token text not null
);

create table if not exists public.participants (
  id uuid not null,
  session_id uuid not null references public.sessions (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (session_id, id)
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  participant_id uuid not null,
  round text not null,
  choice text not null,
  clue text,
  created_at timestamptz not null default now(),
  constraint votes_one_per_round unique (session_id, participant_id, round),
  constraint votes_round_check check (round in ('A', 'B', 'C', 'D', 'ai')),
  constraint votes_choice_check check (
    choice in ('new', 'duplicate', 'update', 'review', 'supported', 'unsupported')
  ),
  constraint votes_participant_fk foreign key (session_id, participant_id)
    references public.participants (session_id, id)
);

alter table public.sessions enable row level security;
alter table public.session_hosts enable row level security;
alter table public.participants enable row level security;
alter table public.votes enable row level security;

revoke all on public.session_hosts from anon, authenticated;
revoke all on public.participants from anon, authenticated;
revoke insert, update, delete on public.sessions from anon, authenticated;
revoke insert, update, delete on public.votes from anon, authenticated;

grant select on public.sessions to anon, authenticated;
grant select on public.votes to anon, authenticated;

drop policy if exists "read sessions" on public.sessions;
create policy "read sessions" on public.sessions
  for select to anon, authenticated
  using (true);

drop policy if exists "read locked votes" on public.votes;
create policy "read locked votes" on public.votes
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.sessions
      where sessions.id = votes.session_id
        and votes.round = any (sessions.locked_rounds)
    )
  );

create or replace function public.bump_participant_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.sessions
  set participant_count = participant_count + 1
  where id = new.session_id;
  return new;
end;
$$;

create or replace function public.bump_submission_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.sessions
  set submission_count = submission_count + 1
  where id = new.session_id
    and (
      (phase = 'voting' and round = new.round)
      or (phase = 'ai_voting' and new.round = 'ai')
    );
  return new;
end;
$$;

drop trigger if exists participants_count on public.participants;
create trigger participants_count
  after insert on public.participants
  for each row execute procedure public.bump_participant_count();

drop trigger if exists votes_count on public.votes;
create trigger votes_count
  after insert on public.votes
  for each row execute procedure public.bump_submission_count();

create or replace function public.create_session(p_code text, p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if p_code !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$' then
    raise exception 'invalid code';
  end if;
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 80 then
    raise exception 'invalid token';
  end if;

  insert into public.sessions (code)
  values (p_code)
  returning id into new_id;

  insert into public.session_hosts (session_id, host_token)
  values (new_id, p_token);

  return json_build_object(
    'id', new_id,
    'code', p_code,
    'phase', 'lobby',
    'round', 'A',
    'participant_count', 0,
    'submission_count', 0,
    'locked_rounds', '[]'::json
  );
exception
  when unique_violation then
    raise exception 'code taken';
end;
$$;

create or replace function public.join_session(p_code text, p_participant uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.sessions;
begin
  select * into s from public.sessions where code = upper(trim(p_code));
  if s.id is null then
    raise exception 'session not found';
  end if;

  insert into public.participants (id, session_id)
  values (p_participant, s.id)
  on conflict do nothing;

  select * into s from public.sessions where id = s.id;
  return json_build_object(
    'id', s.id,
    'code', s.code,
    'phase', s.phase,
    'round', s.round,
    'participant_count', s.participant_count,
    'submission_count', s.submission_count,
    'locked_rounds', to_json(s.locked_rounds)
  );
end;
$$;

create or replace function public.own_vote(p_session uuid, p_participant uuid, p_round text)
returns table(choice text, clue text)
language sql
security definer
set search_path = public
stable
as $$
  select votes.choice, votes.clue
  from public.votes
  where votes.session_id = p_session
    and votes.participant_id = p_participant
    and votes.round = p_round
  limit 1;
$$;

create or replace function public.cast_vote(
  p_session uuid,
  p_participant uuid,
  p_round text,
  p_choice text,
  p_clue text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.sessions;
  clean_clue text;
begin
  select * into s from public.sessions where id = p_session;
  if s.id is null then
    return 'missing';
  end if;

  if not exists (
    select 1 from public.participants
    where session_id = p_session and id = p_participant
  ) then
    return 'not_joined';
  end if;

  if p_round = 'ai' then
    if s.phase <> 'ai_voting' then
      return 'closed';
    end if;
    if p_choice not in ('supported', 'unsupported') then
      return 'invalid';
    end if;
    clean_clue := null;
  elsif p_round in ('A', 'B', 'C', 'D') then
    if s.phase <> 'voting' or s.round <> p_round then
      return 'closed';
    end if;
    if p_choice not in ('new', 'duplicate', 'update', 'review') then
      return 'invalid';
    end if;
    clean_clue := nullif(trim(coalesce(p_clue, '')), '');
    if clean_clue is null or char_length(clean_clue) > 140 then
      return 'invalid';
    end if;
  else
    return 'invalid';
  end if;

  insert into public.votes (session_id, participant_id, round, choice, clue)
  values (p_session, p_participant, p_round, p_choice, clean_clue)
  on conflict (session_id, participant_id, round) do nothing;

  return 'ok';
end;
$$;

create or replace function public.host_action(p_code text, p_token text, p_action text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.sessions;
  token text;
  next_locked text[];
begin
  select * into s from public.sessions where code = upper(trim(p_code));
  if s.id is null then
    raise exception 'session not found';
  end if;

  select host_token into token from public.session_hosts where session_id = s.id;
  if token is distinct from p_token then
    raise exception 'not authorized';
  end if;

  if p_action = 'start' and s.phase = 'lobby' then
    update public.sessions
    set phase = 'staged', round = 'A', submission_count = 0
    where id = s.id;
  elsif p_action = 'open' and s.phase = 'staged' and s.round in ('A', 'B', 'C', 'D') then
    update public.sessions
    set phase = 'voting', submission_count = 0
    where id = s.id;
  elsif p_action = 'close' and s.phase = 'voting' then
    select coalesce(array_agg(distinct item), '{}')
      into next_locked
    from unnest(s.locked_rounds || array[s.round]) as item;
    update public.sessions
    set phase = 'closed', locked_rounds = next_locked
    where id = s.id;
  elsif p_action = 'reveal' and s.phase = 'closed' and s.round in ('A', 'B', 'C') then
    update public.sessions set phase = 'revealed' where id = s.id;
  elsif p_action = 'open_ai' and s.phase = 'closed' and s.round = 'D' then
    update public.sessions
    set phase = 'ai_voting', submission_count = 0
    where id = s.id;
  elsif p_action = 'close' and s.phase = 'ai_voting' and s.round = 'D' then
    select coalesce(array_agg(distinct item), '{}')
      into next_locked
    from unnest(s.locked_rounds || array['ai']) as item;
    update public.sessions
    set phase = 'ai_closed', locked_rounds = next_locked
    where id = s.id;
  elsif p_action = 'reveal' and s.phase = 'ai_closed' and s.round = 'D' then
    update public.sessions set phase = 'revealed' where id = s.id;
  elsif p_action = 'next' and s.phase = 'revealed' and s.round = 'A' then
    update public.sessions set phase = 'staged', round = 'B', submission_count = 0 where id = s.id;
  elsif p_action = 'next' and s.phase = 'revealed' and s.round = 'B' then
    update public.sessions set phase = 'staged', round = 'C', submission_count = 0 where id = s.id;
  elsif p_action = 'next' and s.phase = 'revealed' and s.round = 'C' then
    update public.sessions set phase = 'staged', round = 'D', submission_count = 0 where id = s.id;
  elsif p_action = 'next' and s.phase = 'revealed' and s.round = 'D' then
    update public.sessions set phase = 'summary', round = 'summary' where id = s.id;
  else
    raise exception 'action not available';
  end if;

  select * into s from public.sessions where id = s.id;
  return json_build_object(
    'id', s.id,
    'code', s.code,
    'phase', s.phase,
    'round', s.round,
    'participant_count', s.participant_count,
    'submission_count', s.submission_count,
    'locked_rounds', to_json(s.locked_rounds)
  );
end;
$$;

grant execute on function public.create_session(text, text) to anon, authenticated;
grant execute on function public.join_session(text, uuid) to anon, authenticated;
grant execute on function public.own_vote(uuid, uuid, text) to anon, authenticated;
grant execute on function public.cast_vote(uuid, uuid, text, text, text) to anon, authenticated;
grant execute on function public.host_action(text, text, text) to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.sessions;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

notify pgrst, 'reload schema';
