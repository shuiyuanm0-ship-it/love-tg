-- =============================================================================
-- SoulSpace 爱心打招呼 & 账号交换表迁移脚本
-- 文件：supabase/migrations/20270101_greets.sql
-- =============================================================================
--
-- 【说明】
--   - 取消小程序内私聊，改为「爱心打招呼 → 对方同意 → 交换 Telegram 账号」。
--   - 新建 public.soul_greets 表；旧表 public.soul_signals 保留不动。
--   - 开启 RLS、不建任何 anon/authenticated Policy、撤销 anon/authenticated 权限，
--     仅授予 service_role（Edge Function 网关）全部权限及 sequences 权限。
--   - 本脚本采用幂等写法，可在 Supabase SQL Editor 以 postgres 角色重复执行。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 新建网关业务表：soul_greets
-- -----------------------------------------------------------------------------
create table if not exists public.soul_greets (
  id             bigint generated always as identity primary key,
  sender_tg_id   bigint not null references public.soul_profiles (tg_id) on delete cascade,
  receiver_tg_id bigint not null references public.soul_profiles (tg_id) on delete cascade,
  status         text not null default 'pending'
                   check (status in ('pending', 'accepted', 'rejected')),
  created_at     timestamptz not null default now(),
  responded_at   timestamptz,
  check (sender_tg_id <> receiver_tg_id)
);

-- 唯一约束：防同一发送者对同一接收者重复 pending（同时覆盖已 accepted 状态）
create unique index if not exists idx_soul_greets_unique_active
  on public.soul_greets (sender_tg_id, receiver_tg_id)
  where status in ('pending', 'accepted');

-- 索引：发送者按时间倒序（用于每日限 10 次计数 & 「我发出的」列表）
create index if not exists idx_soul_greets_sender_created
  on public.soul_greets (sender_tg_id, created_at desc);

-- 索引：接收者按状态 + 时间倒序（用于「收到的爱心」pending & 「已交换」列表）
create index if not exists idx_soul_greets_receiver_status_created
  on public.soul_greets (receiver_tg_id, status, created_at desc);

-- 索引：发送者按状态 + 时间倒序（用于「已交换」列表）
create index if not exists idx_soul_greets_sender_status_created
  on public.soul_greets (sender_tg_id, status, created_at desc);

-- -----------------------------------------------------------------------------
-- 2. 开启 RLS、无 anon/authenticated Policy、仅授权 service_role
-- -----------------------------------------------------------------------------
alter table public.soul_greets enable row level security;

revoke all on table public.soul_greets from anon, authenticated;

grant all on table public.soul_greets to service_role;
grant usage, select on all sequences in schema public to service_role;

-- =============================================================================
-- 3. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 RLS 开启状态：
-- SELECT n.nspname, c.relname, c.relrowsecurity
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public' AND c.relname = 'soul_greets';
--
-- 2) 检查无任何 anon/authenticated policy：
-- SELECT schemaname, tablename, policyname, roles, cmd
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'soul_greets';
--
-- 3) 检查 service_role 权限：
-- SELECT table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE grantee = 'service_role' AND table_schema = 'public' AND table_name = 'soul_greets';
