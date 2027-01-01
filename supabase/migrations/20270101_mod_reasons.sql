-- =============================================================================
-- SoulSpace AI 自动审核增量迁移脚本（voice_mod_reason / avatar_mod_reason + 授权检查）
-- 文件：supabase/migrations/20270101_mod_reasons.sql
-- =============================================================================
--
-- 【说明】
--   - public.soul_profiles 增加 voice_mod_reason 与 avatar_mod_reason 列，
--     记录 AI 自动审核（或人工审核）的判定原因。
--   - 增加局部索引加速 mod_pending 查询（仅索引 voice_status='pending' 或 avatar_status='pending'）。
--   - 再次确认 public.soul_profiles 的 RLS 与 service_role 授权，确保 anon/authenticated 无权读写。
--   - 幂等写法，可在 Supabase SQL Editor 以 postgres 角色重复执行。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. soul_profiles 增加审核原因列
-- -----------------------------------------------------------------------------
alter table public.soul_profiles
  add column if not exists voice_mod_reason text;

alter table public.soul_profiles
  add column if not exists avatar_mod_reason text;

-- -----------------------------------------------------------------------------
-- 2. 待审核记录局部索引（加速 mod_pending 扫描）
-- -----------------------------------------------------------------------------
create index if not exists idx_soul_profiles_mod_pending
  on public.soul_profiles (updated_at asc)
  where voice_status = 'pending' or avatar_status = 'pending';

-- -----------------------------------------------------------------------------
-- 3. 确认表级 RLS 与 service_role 权限（grant 检查）
-- -----------------------------------------------------------------------------
alter table public.soul_profiles enable row level security;
revoke all on table public.soul_profiles from anon, authenticated;
grant all on table public.soul_profiles to service_role;

-- =============================================================================
-- 4. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查新列：
-- SELECT column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name IN ('voice_mod_reason', 'avatar_mod_reason');
--
-- 2) 检查局部索引：
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public' AND tablename = 'soul_profiles'
--   AND indexname = 'idx_soul_profiles_mod_pending';
--
-- 3) 检查表级权限（仅 service_role / postgres 拥有权限，anon/authenticated 无记录）：
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND grantee IN ('anon', 'authenticated', 'service_role')
-- ORDER BY grantee, privilege_type;
