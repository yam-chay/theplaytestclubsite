-- מועדון הפלייטסט · סכמת Supabase (טיוטה, טרם הורצה)
-- עיקרון: בטבלאות שהאתר קורא יש רק מזהה ושם תצוגה. מייל נשאר ב־auth.users, טלפון/דיסקורד/הערות ב־member_private (שופט בלבד).
-- הניקוד הוא פנקס (score_events): הטבלה, הדרגה והרקורד מחושבים ממנו ולא נשמרים בנפרד.

create extension if not exists pgcrypto;

-- ---------- זהות ----------
create table if not exists public.allowlist (          -- מי מאושר להיכנס (מייל מהטופס). שופט בלבד.
  email text primary key,
  display_name text,
  role text not null default 'member' check (role in ('member','judge','assist')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (            -- גלוי לחברים מחוברים
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'member' check (role in ('member','judge','assist')),
  status text not null default 'active' check (status in ('active','muted','dq')),
  muted_until timestamptz,
  warns int not null default 0,
  bio text default '',
  hide_on_board boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.member_private (      -- שופט בלבד
  id uuid primary key references public.profiles(id) on delete cascade,
  phone text, discord text, notes text, tags text[] default '{}'
);

create or replace function public.is_judge() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'judge');
$$;
create or replace function public.is_mod() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('judge','assist'));
$$;

-- כניסה ראשונה עם גוגל: נוצר פרופיל רק אם המייל ברשימת המאושרים
create or replace function public.on_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare a public.allowlist;
begin
  select * into a from public.allowlist where lower(email) = lower(new.email);
  if found then
    insert into public.profiles (id, display_name, role) values (new.id, coalesce(a.display_name, split_part(new.email,'@',1)), a.role)
    on conflict (id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_new_user on auth.users;
create trigger trg_new_user after insert on auth.users for each row execute function public.on_new_user();

-- ---------- משחקים, ערבים, שיבוצים ----------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  public_title text,                                   -- מה שחברים רואים לפני שהמשחק נחשף (null = title)
  owner uuid references public.profiles(id),
  genres text[] default '{}', platforms text[] default '{}', stage text, focus text,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'jab' check (type in ('jab','pis','open','tag')),
  starts_at timestamptz not null,
  arena_link text,
  seats int default 8,
  form_before_url text, form_after_url text,           -- טפסים ייעודיים (לא חובה)
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.event_games (
  event_id uuid references public.events(id) on delete cascade,
  game_id uuid references public.games(id) on delete cascade,
  primary key (event_id, game_id)
);

create table if not exists public.participants (       -- בקשת מקום, שיבוץ, השתתפות
  event_id uuid references public.events(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  as_role text not null default 'tester' check (as_role in ('tester','dev')),
  status text not null default 'requested' check (status in ('requested','selected','played','declined')),
  updated_at timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- ---------- פידבק (בתוך האתר) ודירוג המפתח ----------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  tester_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'after' check (kind in ('before','after')),
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (event_id, game_id, tester_id, kind)
);

-- המפתח רואה את הפידבק בלי שם: view בלי tester_id
create or replace view public.dev_inbox with (security_invoker = false) as
  select f.id, f.event_id, f.game_id, f.answers, f.created_at
  from public.feedback f join public.games g on g.id = f.game_id
  where g.owner = auth.uid() and f.kind = 'after';

create table if not exists public.ratings (            -- הדירוג של המפתח לכל פידבק
  feedback_id uuid primary key references public.feedback(id) on delete cascade,
  power int check (power between 1 and 5),             -- כוח פגיעה
  jabs int not null default 0 check (jabs between 0 and 50),
  knockout boolean not null default false,
  uppercut boolean not null default false,
  rated_by uuid references public.profiles(id),
  rated_at timestamptz not null default now()
);

-- ---------- פנקס הנקודות ----------
create table if not exists public.score_events (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  game_id uuid references public.games(id) on delete set null,
  kind text not null check (kind in ('appearance','jab','knockout','power','uppercut','fix')),
  points int not null,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create or replace view public.leaderboard as
  select p.id, p.display_name, coalesce(sum(s.points),0)::int as points,
         count(distinct s.event_id) filter (where s.kind = 'appearance') as appearances
  from public.profiles p left join public.score_events s on s.member_id = p.id
  where p.status <> 'dq' and not p.hide_on_board
  group by p.id, p.display_name;

-- ---------- צ'אט ----------
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  name text not null, topic text default '',
  type text not null default 'open' check (type in ('open','fight','ann')),
  locked boolean not null default false, archived boolean not null default false,
  event_id uuid references public.events(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.channel_access (     -- מי מורשה בערוץ נעול / מי הוצא מערוץ
  channel_id uuid references public.channels(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  access text not null check (access in ('allowed','kicked')),
  primary key (channel_id, member_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  kind text not null default 'msg' check (kind in ('msg','sys')),
  deleted_by text check (deleted_by in ('self','mod')),
  created_at timestamptz not null default now()
);
create table if not exists public.reports (
  message_id uuid references public.messages(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('abuse','leak','spam','nsfw','other')),
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);
create table if not exists public.mod_log (
  id bigserial primary key, actor_id uuid references public.profiles(id), action text not null, detail text,
  created_at timestamptz not null default now()
);

-- ---------- הרשאות (RLS) ----------
alter table public.allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.member_private enable row level security;
alter table public.games enable row level security;
alter table public.events enable row level security;
alter table public.event_games enable row level security;
alter table public.participants enable row level security;
alter table public.feedback enable row level security;
alter table public.ratings enable row level security;
alter table public.score_events enable row level security;
alter table public.channels enable row level security;
alter table public.channel_access enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.mod_log enable row level security;

-- שופט: הכל
do $$ declare t text; begin
  foreach t in array array['allowlist','profiles','member_private','games','events','event_games','participants','feedback','ratings','score_events','channels','channel_access','messages','reports','mod_log'] loop
    execute format('drop policy if exists judge_all on public.%I', t);
    execute format('create policy judge_all on public.%I for all using (public.is_judge()) with check (public.is_judge())', t);
  end loop;
end $$;

-- חברים מחוברים: קוראים פרופילים, משחקים (המפתח רואה גם את שלו), ערבים, שיבוצים, פנקס
create policy read_profiles on public.profiles for select using (auth.uid() is not null);
create policy edit_own_profile on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()) and status = (select status from public.profiles where id = auth.uid()));
create policy read_games on public.games for select using (auth.uid() is not null);
create policy read_events on public.events for select using (auth.uid() is not null and not archived);
create policy read_event_games on public.event_games for select using (auth.uid() is not null);
create policy read_participants on public.participants for select using (auth.uid() is not null);
create policy request_spot on public.participants for insert with check (member_id = auth.uid() and status = 'requested' and as_role = 'tester');
create policy cancel_request on public.participants for delete using (member_id = auth.uid() and status = 'requested');
create policy read_scores on public.score_events for select using (auth.uid() is not null);

-- פידבק: בודק כותב וקורא רק את שלו, ורק לערב ששובץ אליו
create policy own_feedback_read on public.feedback for select using (tester_id = auth.uid());
create policy own_feedback_write on public.feedback for insert with check (
  tester_id = auth.uid() and exists (select 1 from public.participants p where p.event_id = feedback.event_id and p.member_id = auth.uid() and p.status in ('selected','played') and p.as_role = 'tester'));
create policy own_feedback_update on public.feedback for update using (tester_id = auth.uid());

-- דירוג: רק המפתח של המשחק
create policy dev_rates on public.ratings for all using (
  exists (select 1 from public.feedback f join public.games g on g.id = f.game_id where f.id = ratings.feedback_id and g.owner = auth.uid()))
  with check (exists (select 1 from public.feedback f join public.games g on g.id = f.game_id where f.id = ratings.feedback_id and g.owner = auth.uid()));

-- צ'אט: כל החברים קוראים ערוצים לא נעולים (נעול: רק מורשים), כותבים אם לא מושתקים/נפסלו/הוצאו
create or replace function public.can_read_channel(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_mod() or exists (select 1 from public.channels ch where ch.id = c and (not ch.locked or exists
    (select 1 from public.channel_access a where a.channel_id = c and a.member_id = auth.uid() and a.access = 'allowed')));
$$;
create or replace function public.can_write_channel(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_mod() or (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active' and (p.muted_until is null or p.muted_until < now()))
    and exists (select 1 from public.channels ch where ch.id = c and not ch.archived and ch.type <> 'ann'
      and (not ch.locked or exists (select 1 from public.channel_access a where a.channel_id = c and a.member_id = auth.uid() and a.access = 'allowed')))
    and not exists (select 1 from public.channel_access a where a.channel_id = c and a.member_id = auth.uid() and a.access = 'kicked'));
$$;
create policy read_channels on public.channels for select using (auth.uid() is not null);
create policy mod_channels on public.channels for all using (public.is_mod()) with check (public.is_mod());
create policy read_messages on public.messages for select using (public.can_read_channel(channel_id));
create policy post_message on public.messages for insert with check (author_id = auth.uid() and kind = 'msg' and public.can_write_channel(channel_id));
create policy delete_own_message on public.messages for update using (author_id = auth.uid() or public.is_mod());
create policy report_message on public.reports for insert with check (reporter_id = auth.uid());
create policy mod_reads_reports on public.reports for select using (public.is_mod());
create policy mod_access on public.channel_access for all using (public.is_mod()) with check (public.is_mod());
create policy read_own_access on public.channel_access for select using (member_id = auth.uid());

-- זמן אמת לצ'אט
alter publication supabase_realtime add table public.messages;
