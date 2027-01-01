-- =============================================================================
-- SoulSpace 网关模式数据库迁移脚本（新表 soul_* + 锁死旧表 + voices 桶私有化）
-- 文件：supabase/migrations/20270101_gateway_schema.sql
-- =============================================================================
--
-- 【执行前必做：先统计并记录所有旧表行数】
--   线上旧表结构与当前业务不匹配，本脚本不会删除任何旧表或旧数据，但会开启 RLS 并
--   撤销 anon / authenticated 权限（锁死旧表）。执行本脚本前，请先在 Supabase
--   SQL Editor 运行以下查询并将结果截图或记录存档：
--
--   SELECT 'profiles'      AS tbl, count(*) AS cnt FROM public.profiles
--   UNION ALL
--   SELECT 'moments'       AS tbl, count(*) AS cnt FROM public.moments
--   UNION ALL
--   SELECT 'signals'       AS tbl, count(*) AS cnt FROM public.signals
--   UNION ALL
--   SELECT 'voice_listens' AS tbl, count(*) AS cnt FROM public.voice_listens
--   UNION ALL
--   SELECT 'reports'       AS tbl, count(*) AS cnt FROM public.reports
--   UNION ALL
--   SELECT 'orders'        AS tbl, count(*) AS cnt FROM public.orders;
--
-- 【架构说明】
--   - 前端不再直连 PostgREST 或签发自签 HS256 JWT，全部流量走 Edge Function
--     `telegram-api`（单端点网关，每次请求校验 Telegram WebApp initData）。
--   - Edge Function 使用系统自动注入的 SUPABASE_SERVICE_ROLE_KEY 访问数据库与存储。
--   - 所有新建 `soul_*` 业务表全部开启 RLS、不建任何 anon/authenticated Policy、
--     并撤销 anon/authenticated 全部权限（仅 service_role 网关可读写）。
--   - `voices` 存储桶设为私有（public = false），清理旧公开策略且不建新 storage
--     policy，所有上传与播放均由网关签发短期 signed URL。
--
-- 【注意事项】
--   - 请在 Supabase Dashboard -> SQL Editor 中以 postgres 角色执行。
--   - 本脚本采用幂等写法，可安全重复执行。
--   - 回滚脚本见：supabase/migrations/20270101_gateway_schema_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 新建网关业务表：soul_profiles
-- -----------------------------------------------------------------------------
create table if not exists public.soul_profiles (
  tg_id          bigint primary key,
  tg_username    text,
  name           text not null default '灵魂旅人',
  avatar         text not null default '🦊',
  gender         text not null check (gender in ('男生', '女生')),
  target_gender  text not null check (target_gender in ('男生', '女生')),
  city           text not null default '仰光',
  mood           text not null default '深夜失眠中',
  bio            text not null default '',
  tags           text[] not null default '{}',
  voice_path     text,
  voice_sec      int not null default 0 check (voice_sec >= 0 and voice_sec <= 60),
  voice_status   text not null default 'none'
                   check (voice_status in ('none', 'pending', 'approved', 'rejected')),
  account_status text not null default 'active'
                   check (account_status in ('active', 'restricted', 'banned')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

create index if not exists idx_soul_profiles_status_active
  on public.soul_profiles (account_status, last_active_at desc);

-- -----------------------------------------------------------------------------
-- 2. 新建网关业务表：soul_signals
-- -----------------------------------------------------------------------------
create table if not exists public.soul_signals (
  id             bigint generated always as identity primary key,
  sender_tg_id   bigint not null references public.soul_profiles (tg_id) on delete cascade,
  receiver_tg_id bigint not null references public.soul_profiles (tg_id) on delete cascade,
  content        text not null check (char_length(content) >= 1 and char_length(content) <= 500),
  is_read        boolean not null default false,
  created_at     timestamptz not null default now(),
  check (sender_tg_id <> receiver_tg_id)
);

create index if not exists idx_soul_signals_sender_created
  on public.soul_signals (sender_tg_id, created_at desc);

create index if not exists idx_soul_signals_receiver_created
  on public.soul_signals (receiver_tg_id, created_at desc);

create index if not exists idx_soul_signals_unread_pair
  on public.soul_signals (receiver_tg_id, sender_tg_id)
  where is_read = false;

-- -----------------------------------------------------------------------------
-- 3. 新建网关业务表：soul_voice_listens
-- -----------------------------------------------------------------------------
create table if not exists public.soul_voice_listens (
  target_tg_id   bigint not null references public.soul_profiles (tg_id) on delete cascade,
  listener_tg_id bigint not null, -- no FK: verified user may listen before finishing profile
  created_at     timestamptz not null default now(),
  primary key (target_tg_id, listener_tg_id),
  check (target_tg_id <> listener_tg_id)
);

create index if not exists idx_soul_voice_listens_target_created
  on public.soul_voice_listens (target_tg_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. 新建网关业务表：soul_reports
-- -----------------------------------------------------------------------------
create table if not exists public.soul_reports (
  reporter_tg_id bigint not null, -- no FK: verified user may report before finishing profile
  target_tg_id   bigint not null references public.soul_profiles (tg_id) on delete cascade,
  reason         text not null,
  created_at     timestamptz not null default now(),
  primary key (reporter_tg_id, target_tg_id),
  check (reporter_tg_id <> target_tg_id)
);

create index if not exists idx_soul_reports_target_created
  on public.soul_reports (target_tg_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. 新建网关业务表：soul_blocks
-- -----------------------------------------------------------------------------
create table if not exists public.soul_blocks (
  blocker_tg_id bigint not null, -- no FK: verified user may block before finishing profile
  blocked_tg_id bigint not null references public.soul_profiles (tg_id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (blocker_tg_id, blocked_tg_id),
  check (blocker_tg_id <> blocked_tg_id)
);

create index if not exists idx_soul_blocks_blocked
  on public.soul_blocks (blocked_tg_id);

-- -----------------------------------------------------------------------------
-- 6. 所有新表开启 RLS，不建任何 anon/authenticated Policy，撤销全部权限
-- -----------------------------------------------------------------------------
alter table public.soul_profiles      enable row level security;
alter table public.soul_signals       enable row level security;
alter table public.soul_voice_listens enable row level security;
alter table public.soul_reports       enable row level security;
alter table public.soul_blocks        enable row level security;

revoke all on table
  public.soul_profiles,
  public.soul_signals,
  public.soul_voice_listens,
  public.soul_reports,
  public.soul_blocks
from anon, authenticated;

-- 网关以 service_role 操作新表；Management API 建表不自动给 service_role 授权，
-- 缺这步真机 get_me 会 42501 permission denied -> 500（2027-01-01 实测）。
grant all on table
  public.soul_profiles,
  public.soul_signals,
  public.soul_voice_listens,
  public.soul_reports,
  public.soul_blocks
to service_role;
grant usage, select on all sequences in schema public to service_role;

-- -----------------------------------------------------------------------------
-- 7. 举报自动限制触发器（30 天内被 >= 3 个不同用户举报 -> restricted，不覆盖 banned）
-- -----------------------------------------------------------------------------
create or replace function public.soul_auto_restrict_on_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_distinct_reporters bigint;
begin
  select count(distinct r.reporter_tg_id)
  into v_distinct_reporters
  from public.soul_reports r
  where r.target_tg_id = new.target_tg_id
    and r.created_at >= now() - interval '30 days';

  if v_distinct_reporters >= 3 then
    update public.soul_profiles
    set account_status = 'restricted',
        updated_at     = now()
    where tg_id = new.target_tg_id
      and account_status = 'active';
  end if;

  return new;
end;
$$;

revoke all on function public.soul_auto_restrict_on_reports() from public, anon, authenticated;

drop trigger if exists trg_soul_auto_restrict_on_reports on public.soul_reports;
create trigger trg_soul_auto_restrict_on_reports
  after insert on public.soul_reports
  for each row
  execute function public.soul_auto_restrict_on_reports();

-- -----------------------------------------------------------------------------
-- 8. 锁死旧表（开 RLS + 撤销 anon/authenticated 权限；不删表、不删数据）
-- -----------------------------------------------------------------------------
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['profiles', 'moments', 'signals', 'voice_listens', 'reports', 'orders']
  loop
    if to_regclass(format('public.%I', v_tbl)) is not null then
      execute format('alter table public.%I enable row level security', v_tbl);
      execute format('revoke all on table public.%I from anon, authenticated', v_tbl);
    end if;
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. Storage `voices` 桶私有化（清理旧公开策略，不新建任何 storage policy）
-- -----------------------------------------------------------------------------
-- 1048576 字节 = 1MB；仅允许常见音频 MIME 类型。
update storage.buckets
set
  public = false,
  file_size_limit = 1048576,
  allowed_mime_types = array[
    'audio/mp4',
    'audio/m4a',
    'audio/webm',
    'audio/ogg',
    'audio/mpeg'
  ]
where id = 'voices';

drop policy if exists "voices_read"   on storage.objects;
drop policy if exists "voices_insert" on storage.objects;
drop policy if exists "voices_update" on storage.objects;

-- =============================================================================
-- 10. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查新表与旧表的 RLS 开关状态（relrowsecurity 应全部为 true）：
-- SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relname IN (
--     'soul_profiles', 'soul_signals', 'soul_voice_listens', 'soul_reports', 'soul_blocks',
--     'profiles', 'moments', 'signals', 'voice_listens', 'reports', 'orders'
--   )
-- ORDER BY c.relname;
--
-- 2) 检查新表无任何 anon/authenticated policy，且 storage.objects 无旧公开 voices_* policy：
-- SELECT schemaname, tablename, policyname, roles, cmd
-- FROM pg_policies
-- WHERE (schemaname = 'public'
--        AND tablename IN ('soul_profiles', 'soul_signals', 'soul_voice_listens', 'soul_reports', 'soul_blocks'))
--    OR (schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'voices%')
-- ORDER BY schemaname, tablename, policyname;
--
-- 3) 检查 voices 桶配置（public 应为 false，file_size_limit 为 1048576）：
-- SELECT id, name, public, file_size_limit, allowed_mime_types
-- FROM storage.buckets
-- WHERE id = 'voices';
--
-- 4) 检查举报自动限制触发器：
-- SELECT t.tgname AS trigger_name, c.relname AS table_name, p.proname AS function_name
-- FROM pg_trigger t
-- JOIN pg_class c ON c.oid = t.tgrelid
-- JOIN pg_proc p ON p.oid = t.tgfoid
-- WHERE NOT t.tgisinternal
--   AND t.tgname = 'trg_soul_auto_restrict_on_reports';
