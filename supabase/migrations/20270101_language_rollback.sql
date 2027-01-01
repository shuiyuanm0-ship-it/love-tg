-- =============================================================================
-- SoulSpace 用户语言偏好回滚脚本（对应 20270101_language.sql）
-- 文件：supabase/migrations/20270101_language_rollback.sql
-- =============================================================================
--
-- 【说明】
--   - 删除 public.soul_profiles.language 列及其白名单约束 soul_profiles_language_check。
--   - 仅在需要撤回语言列迁移时执行；已写入的用户语言偏好将会丢失。
--   - 本脚本采用幂等写法，可重复执行。
-- =============================================================================

alter table public.soul_profiles
  drop constraint if exists soul_profiles_language_check;

alter table public.soul_profiles
  drop column if exists language;

-- =============================================================================
-- 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- SELECT column_name
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name = 'language';
