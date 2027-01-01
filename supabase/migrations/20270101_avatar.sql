-- =============================================================================
-- SoulSpace 自定义照片头像迁移脚本（soul_profiles 扩列 + avatars 私有桶）
-- 文件：supabase/migrations/20270101_avatar.sql
-- =============================================================================
--
-- 【说明】
--   - public.soul_profiles 增加 avatar_path（Storage 相对路径）与 avatar_status
--     （none / pending / approved / rejected），与声音名片采用一致的审核机制。
--   - 新建私有 Storage 桶 `avatars`（public = false，1MB 上限，仅允许 jpeg/png/webp），
--     不建任何 anon/authenticated storage policy，所有上传与读取均经网关签发短期 signed URL。
--   - 再次确认 public.soul_profiles 的 RLS 与 service_role 授权，防止权限缺失。
--   - 本脚本采用幂等写法，可在 Supabase SQL Editor 以 postgres 角色重复执行。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. soul_profiles 增加头像字段
-- -----------------------------------------------------------------------------
alter table public.soul_profiles
  add column if not exists avatar_path text;

alter table public.soul_profiles
  add column if not exists avatar_status text not null default 'none';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'soul_profiles_avatar_status_check'
      and conrelid = 'public.soul_profiles'::regclass
  ) then
    alter table public.soul_profiles
      add constraint soul_profiles_avatar_status_check
      check (avatar_status in ('none', 'pending', 'approved', 'rejected'));
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. 确认表级 RLS 与 service_role 权限
-- -----------------------------------------------------------------------------
alter table public.soul_profiles enable row level security;
revoke all on table public.soul_profiles from anon, authenticated;
grant all on table public.soul_profiles to service_role;

-- -----------------------------------------------------------------------------
-- 3. 新建私有 Storage 桶 `avatars`（1MB 上限，图片 MIME 白名单，无 anon policy）
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 1048576,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "avatars_read"   on storage.objects;
drop policy if exists "avatars_insert" on storage.objects;
drop policy if exists "avatars_update" on storage.objects;
drop policy if exists "avatars_delete" on storage.objects;

-- =============================================================================
-- 4. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 soul_profiles 新列与默认值：
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'soul_profiles'
--   AND column_name IN ('avatar_path', 'avatar_status');
--
-- 2) 检查 avatars 桶配置（public=false, file_size_limit=1048576）：
-- SELECT id, name, public, file_size_limit, allowed_mime_types
-- FROM storage.buckets
-- WHERE id = 'avatars';
--
-- 3) 检查无任何 avatars* storage policy：
-- SELECT schemaname, tablename, policyname, roles, cmd
-- FROM pg_policies
-- WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'avatars%';
