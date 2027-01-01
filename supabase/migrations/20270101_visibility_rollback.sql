-- =============================================================================
-- SoulSpace 暂停匹配开关回滚脚本（对应 20270101_visibility.sql）
-- 文件：supabase/migrations/20270101_visibility_rollback.sql
-- =============================================================================
--
-- 【说明】
--   - 删除 idx_soul_profiles_pool_visible 索引及 public.soul_profiles.is_visible 列。
--   - 仅在需要撤回暂停匹配迁移时执行；用户已设置的暂停状态将会丢失。
--   - 本脚本采用幂等写法，可重复执行。
-- =============================================================================

drop index if exists public.idx_soul_profiles_pool_visible;

alter table public.soul_profiles
  drop column if exists is_visible;

-- =============================================================================
-- 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- SELECT column_name
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name = 'is_visible';
