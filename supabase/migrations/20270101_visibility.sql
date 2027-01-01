-- =============================================================================
-- SoulSpace 暂停匹配开关迁移脚本（soul_profiles 增加 is_visible 列）
-- 文件：supabase/migrations/20270101_visibility.sql
-- =============================================================================
--
-- 【说明】
--   - public.soul_profiles 增加 is_visible 列（boolean，非空，默认 true）。
--     is_visible = true  表示正常参与星球池 / 声音盲盒 / 灵魂匹配；
--     is_visible = false 表示暂停匹配：他人匹配不到（get_pool 过滤）且无法对其发新爱心，
--     但已交换账号与已收到的待处理爱心不受影响。
--   - 表级授权（grant all on table public.soul_profiles to service_role）自动覆盖新增列，
--     下方仍显式确认 RLS 与 service_role 授权，确保权限一致。
--   - 本脚本采用幂等写法，可在 Supabase SQL Editor 以 postgres 角色重复执行。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. soul_profiles 增加 is_visible 字段（老数据自动回填为 true）
-- -----------------------------------------------------------------------------
alter table public.soul_profiles
  add column if not exists is_visible boolean not null default true;

update public.soul_profiles
set is_visible = true
where is_visible is null;

-- -----------------------------------------------------------------------------
-- 2. 索引优化：加速 get_pool 活跃可见用户查询
-- -----------------------------------------------------------------------------
create index if not exists idx_soul_profiles_pool_visible
  on public.soul_profiles (account_status, is_visible, last_active_at desc);

-- -----------------------------------------------------------------------------
-- 3. 确认表级 RLS 与 service_role 授权（表级授权自动覆盖新列 is_visible）
-- -----------------------------------------------------------------------------
alter table public.soul_profiles enable row level security;
revoke all on table public.soul_profiles from anon, authenticated;
grant all on table public.soul_profiles to service_role;

-- =============================================================================
-- 4. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 soul_profiles.is_visible 列定义与默认值：
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name = 'is_visible';
--
-- 2) 检查索引：
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public' AND tablename = 'soul_profiles'
--   AND indexname = 'idx_soul_profiles_pool_visible';
--
-- 3) 检查 service_role 授权：
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND grantee = 'service_role';
