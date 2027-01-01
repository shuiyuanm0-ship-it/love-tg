-- =============================================================================
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !!!  DO NOT RUN - 已废弃（DEPRECATED）                                    !!!
-- !!!                                                                       !!!
-- !!!  本脚本对应已废弃的 20270101_security_phase2.sql（自签 HS256 + 直连    !!!
-- !!!  旧表 RLS 方案）。当前已全面替换为 Edge Function 网关模式。            !!!
-- !!!                                                                       !!!
-- !!!  请改用新回滚脚本：supabase/migrations/20270101_gateway_schema_rollback.sql
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- =============================================================================
--
-- =============================================================================
-- ！！！！！！！！！！！！！！！！！！  高危警告  ！！！！！！！！！！！！！！！！！！
--
--   本脚本是 SoulSpace 第 2 批安全加固的【紧急回滚脚本】！
--   执行本脚本等于重新敞开所有数据大门：
--     - 6 张业务表将关闭 RLS，anon / authenticated 恢复全表读写（含 tg_username）
--     - 审核字段防篡改触发器将被移除
--     - voices 存储桶将恢复为完全公开（public = true），anon 可随意读/上传/覆盖
--
--   【仅限】新版前端上线后出现严重线上故障且无法快速修复时，作为临时止血手段使用！
--   故障排除后必须尽快重新应用 20270101_security_phase2.sql。
--
-- 文件：supabase/migrations/20270101_security_phase2_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 删除新建的业务表 RLS 策略
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_authenticated"    on public.profiles;
drop policy if exists "profiles_insert_own"              on public.profiles;
drop policy if exists "profiles_update_own"              on public.profiles;

drop policy if exists "signals_select_participant"       on public.signals;
drop policy if exists "signals_insert_sender"            on public.signals;
drop policy if exists "signals_update_receiver"          on public.signals;

drop policy if exists "voice_listens_select_participant" on public.voice_listens;
drop policy if exists "voice_listens_insert_listener"    on public.voice_listens;

drop policy if exists "reports_select_reporter"          on public.reports;
drop policy if exists "reports_insert_reporter"          on public.reports;

-- -----------------------------------------------------------------------------
-- 2. 关闭 6 张业务表的 RLS
-- -----------------------------------------------------------------------------
alter table public.profiles      disable row level security;
alter table public.signals       disable row level security;
alter table public.voice_listens disable row level security;
alter table public.reports       disable row level security;
alter table public.moments       disable row level security;
alter table public.orders        disable row level security;

-- -----------------------------------------------------------------------------
-- 3. 恢复表级 GRANT（危险状态，仅供紧急回滚！）
-- -----------------------------------------------------------------------------
-- 警告：下方语句会将 6 张表的全部操作权限重新授予 anon 与 authenticated，
-- 属于严重不安全状态，仅用于紧急回退到第 2 批加固前的旧版前端兼容状态。
grant all on table
  public.profiles,
  public.signals,
  public.voice_listens,
  public.reports,
  public.moments,
  public.orders
to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. 删除防篡改触发器及辅助函数
-- -----------------------------------------------------------------------------
drop trigger if exists trg_guard_profile_moderation on public.profiles;
drop function if exists public.guard_profile_moderation();
drop function if exists public.current_tg_id();

-- -----------------------------------------------------------------------------
-- 5. 恢复 voices 桶为公开，并清除大小/MIME 限制
-- -----------------------------------------------------------------------------
update storage.buckets
set
  public = true,
  file_size_limit = null,
  allowed_mime_types = null
where id = 'voices';

-- -----------------------------------------------------------------------------
-- 6. 删除新建的 storage.objects 策略，重建旧的 3 条公开策略
-- -----------------------------------------------------------------------------
drop policy if exists "voices_select_authenticated" on storage.objects;
drop policy if exists "voices_insert_own_folder"    on storage.objects;
drop policy if exists "voices_update_own_folder"    on storage.objects;
drop policy if exists "voices_delete_own_folder"    on storage.objects;

drop policy if exists "voices_read"   on storage.objects;
create policy "voices_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'voices');

drop policy if exists "voices_insert" on storage.objects;
create policy "voices_insert"
  on storage.objects
  for insert
  to public
  with check (bucket_id = 'voices');

drop policy if exists "voices_update" on storage.objects;
create policy "voices_update"
  on storage.objects
  for update
  to public
  using (bucket_id = 'voices')
  with check (bucket_id = 'voices');

-- -----------------------------------------------------------------------------
-- 备注：
--   如果此前已经执行过 profiles.voice_url 的“公开 URL 转相对路径”迁移，
--   而回滚后的旧版前端依赖完整的公开 URL 播放语音，请手动为相对路径补回
--   `https://<project-ref>.supabase.co/storage/v1/object/public/voices/` 前缀。
-- -----------------------------------------------------------------------------
