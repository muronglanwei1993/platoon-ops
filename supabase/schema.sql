-- ============================================================================
-- 特种兵作战工作台（开源通用版）Supabase 一键完整建表与密钥库初始化脚本
-- 用法：登录 Supabase 控制台 → SQL Editor → 粘贴全部内容点击 Run 即可完成部署！
-- ============================================================================

-- 1. 班级成员表（公开基础档案，绝不暴露个人密钥）
create table if not exists public.squad_members (
  id text primary key,
  name text not null,
  role text not null check (role in ('monitor', 'deputy', 'member')),
  role_label text not null,
  pin text not null default '',
  avatar_color text not null default '#D8AE52',
  avatar_url text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. 月度作战主题与阶段配置表（支持全年 1~12 月动态导入更新）
create table if not exists public.monthly_plans (
  month_key text primary key,
  title text not null,
  subtitle text not null default '',
  objective_title text not null default '',
  objective_tags text not null default '',
  weeks_json jsonb not null default '[]'::jsonb,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 3. 每日作战日程表（班长更新后全班自动实时同步）
create table if not exists public.schedule_days (
  date_key text primary key,
  month_key text not null,
  week_code text not null,
  weekday text not null,
  type text not null,
  title text not null,
  topic text not null default '',
  detail text not null default '',
  time_range text not null default '',
  homework text not null default '',
  reviewer text not null default '',
  special_tag text not null default '',
  is_big_class boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 4. 每日 SOP 打卡与日记表
create table if not exists public.daily_checkins (
  id text primary key,
  member_id text not null references public.squad_members(id) on delete cascade,
  date_key text not null,
  attended boolean not null default false,
  input_done boolean not null default false,
  homework_done boolean not null default false,
  feedback_done boolean not null default false,
  declaration_done boolean not null default false,
  journal_note text not null default '',
  focus_minutes int not null default 0,
  updated_at timestamptz not null default now()
);

-- 5. 番茄钟专注记录表
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  member_id text not null references public.squad_members(id) on delete cascade,
  date_key text not null,
  mode text not null,
  task_title text not null,
  minutes int not null,
  completed_at timestamptz not null default now()
);

-- 6. 战术分明细流水表
create table if not exists public.tactical_events (
  id uuid primary key default gen_random_uuid(),
  member_id text not null references public.squad_members(id) on delete cascade,
  date_key text not null,
  rule_label text not null,
  points int not null,
  scope text not null default 'personal',
  note text not null default '',
  created_by text not null default '',
  created_at timestamptz not null default now()
);

-- 7. 感想与当前卡点互助板块表
create table if not exists public.squad_reflections (
  id uuid primary key default gen_random_uuid(),
  member_id text not null references public.squad_members(id) on delete cascade,
  date_key text not null,
  category text not null check (category in ('reflection', 'blocker', 'breakthrough')),
  title text not null,
  content text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  likes int not null default 0,
  replies_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 索引优化
create index if not exists idx_checkins_member_date on public.daily_checkins (member_id, date_key);
create index if not exists idx_focus_member_date on public.focus_sessions (member_id, date_key);
create index if not exists idx_events_member_date on public.tactical_events (member_id, date_key);
create index if not exists idx_reflections_created on public.squad_reflections (created_at desc);

-- ============================================================================
-- Data API 显式授权与 RLS 行级安全策略
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.squad_members,
  public.monthly_plans,
  public.schedule_days,
  public.daily_checkins,
  public.focus_sessions,
  public.tactical_events,
  public.squad_reflections
to anon, authenticated;

alter table public.squad_members enable row level security;
alter table public.monthly_plans enable row level security;
alter table public.schedule_days enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.tactical_events enable row level security;
alter table public.squad_reflections enable row level security;

drop policy if exists "squad_all_members" on public.squad_members;
create policy "squad_all_members" on public.squad_members for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_plans" on public.monthly_plans;
create policy "squad_all_plans" on public.monthly_plans for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_days" on public.schedule_days;
create policy "squad_all_days" on public.schedule_days for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_checkins" on public.daily_checkins;
create policy "squad_all_checkins" on public.daily_checkins for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_focus" on public.focus_sessions;
create policy "squad_all_focus" on public.focus_sessions for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_tactical" on public.tactical_events;
create policy "squad_all_tactical" on public.tactical_events for all to anon, authenticated using (true) with check (true);
drop policy if exists "squad_all_reflections" on public.squad_reflections;
create policy "squad_all_reflections" on public.squad_reflections for all to anon, authenticated using (true) with check (true);

-- ============================================================================
-- 一人一密私有密钥库（存放在不对外暴露的 private schema，接口零泄漏）
-- ============================================================================
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.squad_member_keys (
  member_id text primary key references public.squad_members(id) on delete cascade,
  access_key text not null,
  normalized_key text generated always as (upper(regexp_replace(trim(access_key), '[^A-Za-z0-9]', '', 'g'))) stored,
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_private_member_keys_norm
  on private.squad_member_keys (normalized_key);

-- 1. 校验单条 KEY，仅返回匹配到的本人 member_id 与标准格式 KEY
create or replace function public.verify_member_key(p_key text)
returns table (member_id text, canonical_key text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_norm text;
begin
  v_norm := upper(regexp_replace(trim(coalesce(p_key, '')), '[^A-Za-z0-9]', '', 'g'));
  if length(v_norm) < 4 then
    return;
  end if;

  return query
  select k.member_id, k.access_key
  from private.squad_member_keys k
  where k.normalized_key = v_norm
  limit 1;
end;
$$;

-- 2. 仅限班长/副班长查看全班密钥库
create or replace function public.cadre_list_member_keys(p_cadre_key text)
returns table (member_id text, access_key text, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_norm text;
  v_role text;
begin
  v_norm := upper(regexp_replace(trim(coalesce(p_cadre_key, '')), '[^A-Za-z0-9]', '', 'g'));
  if length(v_norm) < 4 then
    return;
  end if;

  select m.role into v_role
  from private.squad_member_keys k
  join public.squad_members m on m.id = k.member_id
  where k.normalized_key = v_norm
  limit 1;

  if v_role not in ('monitor', 'deputy') then
    return;
  end if;

  return query
  select k.member_id, k.access_key, k.updated_at
  from private.squad_member_keys k
  join public.squad_members m on m.id = k.member_id
  order by m.sort_order asc, m.id asc;
end;
$$;

-- 3. 本人修改或班委重置 KEY（全局唯一性校验）
create or replace function public.update_member_key(
  p_actor_key text,
  p_target_member_id text,
  p_new_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_norm text;
  v_actor_id text;
  v_actor_role text;
  v_clean_new text;
  v_new_norm text;
  v_conflict text;
begin
  v_actor_norm := upper(regexp_replace(trim(coalesce(p_actor_key, '')), '[^A-Za-z0-9]', '', 'g'));
  select k.member_id, m.role
    into v_actor_id, v_actor_role
  from private.squad_member_keys k
  join public.squad_members m on m.id = k.member_id
  where k.normalized_key = v_actor_norm
  limit 1;

  if v_actor_id is null then
    return jsonb_build_object('ok', false, 'error', '当前登录 KEY 已失效，请重新登录');
  end if;

  if v_actor_id <> p_target_member_id and v_actor_role not in ('monitor', 'deputy') then
    return jsonb_build_object('ok', false, 'error', '仅本人或班长/副班长可修改该战友的 KEY');
  end if;

  v_clean_new := upper(regexp_replace(trim(coalesce(p_new_key, '')), '\s+', '', 'g'));
  v_new_norm := upper(regexp_replace(v_clean_new, '[^A-Za-z0-9]', '', 'g'));

  if length(v_new_norm) < 6 or length(v_new_norm) > 24 then
    return jsonb_build_object('ok', false, 'error', 'KEY 必须包含 6~24 位字母或数字');
  end if;

  select k.member_id into v_conflict
  from private.squad_member_keys k
  where k.normalized_key = v_new_norm
    and k.member_id <> p_target_member_id
  limit 1;

  if v_conflict is not null then
    return jsonb_build_object('ok', false, 'error', '该 KEY 已被其他战友占用，请换一个');
  end if;

  insert into private.squad_member_keys (member_id, access_key, updated_at)
  values (p_target_member_id, v_clean_new, now())
  on conflict (member_id) do update
    set access_key = excluded.access_key,
        updated_at = now();

  return jsonb_build_object('ok', true, 'member_id', p_target_member_id, 'access_key', v_clean_new);
end;
$$;

revoke all on function public.verify_member_key(text) from public;
revoke all on function public.cadre_list_member_keys(text) from public;
revoke all on function public.update_member_key(text, text, text) from public;

grant execute on function public.verify_member_key(text) to anon, authenticated;
grant execute on function public.cadre_list_member_keys(text) to anon, authenticated;
grant execute on function public.update_member_key(text, text, text) to anon, authenticated;

-- ============================================================================
-- 开启 Realtime 实时订阅（打卡、排行榜、卡点、改名换头像全班秒同步）
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.squad_members;
  alter publication supabase_realtime add table public.daily_checkins;
  alter publication supabase_realtime add table public.focus_sessions;
  alter publication supabase_realtime add table public.schedule_days;
  alter publication supabase_realtime add table public.monthly_plans;
  alter publication supabase_realtime add table public.tactical_events;
  alter publication supabase_realtime add table public.squad_reflections;
exception when duplicate_object then
  null;
end $$;

-- ============================================================================
-- 示例初始化成员与 KEY（正式建班时，建议运行 `node scripts/generate-keys.mjs`
-- 生成你班真实成员与随机 KEY 后，替换下方两段 INSERT 语句！）
-- ============================================================================
insert into public.squad_members (id, name, role, role_label, pin, avatar_color, avatar_url, sort_order) values
  ('m_monitor', '班长（示例）', 'monitor', '班长', '', '#E5B44A', '', 1),
  ('m_deputy',  '副班长（示例）', 'deputy', '副班长', '', '#D89648', '', 2),
  ('m_01',      '战友一号', 'member', '特种兵', '', '#58D189', '', 3),
  ('m_02',      '战友二号', 'member', '特种兵', '', '#67B8DE', '', 4),
  ('m_03',      '战友三号', 'member', '特种兵', '', '#E3886B', '', 5),
  ('m_04',      '战友四号', 'member', '特种兵', '', '#A78BFA', '', 6)
on conflict (id) do nothing;

insert into private.squad_member_keys (member_id, access_key) values
  ('m_monitor', 'CAMP-DEMO01'),
  ('m_deputy',  'CAMP-DEMO02'),
  ('m_01',      'CAMP-DEMO03'),
  ('m_02',      'CAMP-DEMO04'),
  ('m_03',      'CAMP-DEMO05'),
  ('m_04',      'CAMP-DEMO06')
on conflict (member_id) do nothing;
