-- =============================================================================
-- SoulSpace 用户语言偏好迁移脚本（soul_profiles 增加 language 列）
-- 文件：supabase/migrations/20270101_language.sql
-- =============================================================================
--
-- 【说明】
--   - public.soul_profiles 增加 language 列（text，非空，默认 'my'，白名单 zh/en/my），
--     与前端默认缅语一致，供 Telegram 机器人通知按接收方语言选择文案。
--   - 再次确认 public.soul_profiles 的 RLS 与 service_role 授权，防止权限缺失。
--   - 本脚本采用幂等写法，可在 Supabase SQL Editor 以 postgres 角色重复执行。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. soul_profiles 增加 language 字段与白名单约束
-- -----------------------------------------------------------------------------
alter table public.soul_profiles
  add column if not exists language text not null default 'my';

update public.soul_profiles
set language = 'my'
where language is null or language not in ('zh', 'en', 'my');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'soul_profiles_language_check'
      and conrelid = 'public.soul_profiles'::regclass
  ) then
    alter table public.soul_profiles
      add constraint soul_profiles_language_check
      check (language in ('zh', 'en', 'my'));
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. 确认表级 RLS 与 service_role 权限
-- -----------------------------------------------------------------------------
alter table public.soul_profiles enable row level security;
revoke all on table public.soul_profiles from anon, authenticated;
grant all on table public.soul_profiles to service_role;

-- =============================================================================
-- 3. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 soul_profiles.language 列定义与默认值：
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name = 'language';
--
-- 2) 检查白名单约束：
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.soul_profiles'::regclass
--   AND conname = 'soul_profiles_language_check';
--
-- 3) 检查 service_role 授权：
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND grantee = 'service_role';
