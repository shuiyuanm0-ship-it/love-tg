-- =============================================================================
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !!!  DO NOT RUN - 已废弃（DEPRECATED）                                    !!!
-- !!!                                                                       !!!
-- !!!  原因：                                                               !!!
-- !!!    1. 线上旧表（profiles/signals/voice_listens/reports/moments/orders）!!!
-- !!!       实际列结构与本脚本假设不符，直接执行会报错或破坏权限。            !!!
-- !!!    2. Supabase JWT 已迁移非对称 ECC，自签 HS256 JWT + 直连 RLS 方案   !!!
-- !!!       不可靠，已全面替换为 Edge Function 网关模式。                    !!!
-- !!!                                                                       !!!
-- !!!  请改用新迁移脚本：supabase/migrations/20270101_gateway_schema.sql     !!!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- =============================================================================
--
-- =============================================================================
-- SoulSpace 第 2 批安全加固脚本（RLS + 列级权限 + 防篡改触发器 + voices 桶私有化）
-- 文件：supabase/migrations/20270101_security_phase2.sql
-- =============================================================================
--
-- 【用途】
--   1. 新增 public.current_tg_id() 辅助函数，从自定义 JWT claims 中读取 tg_id。
--   2. 对 6 张业务表（profiles / signals / voice_listens / reports / moments / orders）
--      全部启用 Row Level Security（RLS），并按最小权限配置 Policy 与列级/表级 GRANT。
--   3. 为 profiles 增加 BEFORE INSERT OR UPDATE 触发器，防止客户端篡改
--      voice_status 与 account_status 审核状态。
--   4. 将 voices 存储桶改为私有（public = false），限制单文件大小与 MIME 类型，
--      并收紧 storage.objects 访问策略（仅 authenticated 可签发读取，且仅能写/删自己目录）。
--
-- 【前置条件】
--   - 必须先部署 Edge Function `telegram-auth`（verify_jwt = false）。
--   - 必须在 Supabase 项目中配置好 Secrets：
--       TELEGRAM_BOT_TOKEN
--       SUPABASE_JWT_SECRET
--   - 确认 `telegram-auth` 已能正常签发包含 aud='authenticated'、role='authenticated'、
--     sub='<tg_id>'、tg_id=<bigint> 的 JWT。
--
-- 【推荐执行顺序】
--   1. 部署 telegram-auth 并设置 Secrets，验证接口可返回合法 JWT。
--   2. 核对下方 profiles 列级 GRANT 清单与实际表结构是否一致（见注意事项）。
--   3. 在 Supabase Dashboard -> SQL Editor 中执行本脚本。
--   4. 推送并发布新版前端（携带 JWT、使用 signed URL 访问语音）。
--   5. 确认无误后，按需执行文末注释中的旧 voice_url 相对路径迁移语句。
--
-- 【注意事项】
--   - 请在 Supabase SQL Editor 中以 postgres（或数据库 owner）角色执行。
--   - 执行前强烈建议先做数据库备份，并熟悉同目录下的回滚脚本：
--       supabase/migrations/20270101_security_phase2_rollback.sql
--   - 本脚本对 Policy、Trigger、Function 均采用幂等写法（DROP IF EXISTS / CREATE OR REPLACE），
--     可安全重复执行。
--   - 执行前请先核对 public.profiles 的实际列名与列类型（特别是 voice_status / account_status
--     是否为自定义 ENUM 类型）。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 辅助函数：public.current_tg_id()
-- -----------------------------------------------------------------------------
-- 说明：为什么不使用 Supabase 内置的 auth.uid()？
--   auth.uid() 内部会将 JWT 的 sub claim 强制转换为 uuid 类型；
--   本项目 telegram-auth 签发的 sub 是 Telegram 用户 ID 的纯数字字符串（非 UUID），
--   调用 auth.uid() 会触发 invalid input syntax for type uuid 报错或返回 NULL。
--   因此直接从 auth.jwt() ->> 'tg_id' 读取并安全转换为 bigint；缺失或格式异常时返回 NULL。

create or replace function public.current_tg_id()
returns bigint
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_raw text;
begin
  v_raw := auth.jwt() ->> 'tg_id';
  if v_raw is null or btrim(v_raw) = '' then
    return null;
  end if;
  return v_raw::bigint;
exception
  when others then
    return null;
end;
$$;

revoke all on function public.current_tg_id() from public;
grant execute on function public.current_tg_id() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. 6 张业务表全部启用 RLS
-- -----------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.signals       enable row level security;
alter table public.voice_listens enable row level security;
alter table public.reports       enable row level security;
alter table public.moments       enable row level security;
alter table public.orders        enable row level security;

-- -----------------------------------------------------------------------------
-- 3. profiles 表：RLS 策略 + 列级权限
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (tg_id = public.current_tg_id());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (tg_id = public.current_tg_id())
  with check (tg_id = public.current_tg_id());

-- 不为 profiles 创建 DELETE 策略，禁止客户端删除资料行。

-- 列级权限设计取舍说明：
--   - 通过列级 GRANT SELECT 屏蔽 tg_username，前端现有显式列查询完全无需改造，
--     且任何客户端用户（包含本人，前端业务不需要回读 tg_username）均无法读取 tg_username。
--   - 代价：未来给 profiles 新增需要被前端读取的业务列时，必须记得同步执行
--     `GRANT SELECT (<new_column>) ON TABLE public.profiles TO authenticated;`。
--
-- 【执行前必看 - 列名核对提醒】
--   PostgreSQL 对列级 GRANT 会严格校验列名是否存在；若下方任一列在你的 profiles 表中不存在，
--   执行会直接报错（column "..." of relation "profiles" does not exist）。
--   请先用 `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles';`
--   核对实际列名，删掉不存在的列后再执行。

revoke all on table public.profiles from anon, authenticated;

grant select (
  tg_id,
  name,
  avatar,
  gender,
  target_gender,
  city,
  mood,
  bio,
  tags,
  voice_url,
  voice_sec,
  voice_status,
  account_status,
  last_active_at,
  created_at
) on table public.profiles to authenticated;

-- 授予全部列（含 tg_username）的 INSERT / UPDATE 权限，配合上方 RLS 仅允许写本人行。
-- 注意：PostgreSQL 中授予 INSERT / UPDATE 不会隐式授予 SELECT 权限。
grant insert, update on table public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- 4. signals 表：RLS 策略 + 列级权限
-- -----------------------------------------------------------------------------
drop policy if exists "signals_select_participant" on public.signals;
create policy "signals_select_participant"
  on public.signals
  for select
  to authenticated
  using (
    sender_tg_id = public.current_tg_id()
    or receiver_tg_id = public.current_tg_id()
  );

drop policy if exists "signals_insert_sender" on public.signals;
create policy "signals_insert_sender"
  on public.signals
  for insert
  to authenticated
  with check (sender_tg_id = public.current_tg_id());

drop policy if exists "signals_update_receiver" on public.signals;
create policy "signals_update_receiver"
  on public.signals
  for update
  to authenticated
  using (receiver_tg_id = public.current_tg_id())
  with check (receiver_tg_id = public.current_tg_id());

-- 不为 signals 创建 DELETE 策略。

revoke all on table public.signals from anon, authenticated;
grant select, insert on table public.signals to authenticated;
-- 接收方仅允许更新 is_read 标记，防止篡改信号正文或收发方字段。
grant update (is_read) on table public.signals to authenticated;

-- -----------------------------------------------------------------------------
-- 5. voice_listens 表：RLS 策略 + 表级权限
-- -----------------------------------------------------------------------------
-- 说明：为什么 listener_tg_id 也能 SELECT 自己听过的记录？
--   前端写入收听记录使用 upsert(..., { onConflict, ignoreDuplicates: true })，
--   底层为 INSERT ... ON CONFLICT DO NOTHING；PostgreSQL / PostgREST 在处理唯一键冲突时
--   要求当前用户能够看到冲突行，否则会报错。因此允许 target 与 listener 双方读取。
drop policy if exists "voice_listens_select_participant" on public.voice_listens;
create policy "voice_listens_select_participant"
  on public.voice_listens
  for select
  to authenticated
  using (
    target_tg_id = public.current_tg_id()
    or listener_tg_id = public.current_tg_id()
  );

drop policy if exists "voice_listens_insert_listener" on public.voice_listens;
create policy "voice_listens_insert_listener"
  on public.voice_listens
  for insert
  to authenticated
  with check (listener_tg_id = public.current_tg_id());

-- 不为 voice_listens 创建 UPDATE / DELETE 策略。

revoke all on table public.voice_listens from anon, authenticated;
grant select, insert on table public.voice_listens to authenticated;

-- -----------------------------------------------------------------------------
-- 6. reports 表：RLS 策略 + 表级权限
-- -----------------------------------------------------------------------------
drop policy if exists "reports_select_reporter" on public.reports;
create policy "reports_select_reporter"
  on public.reports
  for select
  to authenticated
  using (reporter_tg_id = public.current_tg_id());

drop policy if exists "reports_insert_reporter" on public.reports;
create policy "reports_insert_reporter"
  on public.reports
  for insert
  to authenticated
  with check (reporter_tg_id = public.current_tg_id());

-- 不为 reports 创建 UPDATE / DELETE 策略。

revoke all on table public.reports from anon, authenticated;
grant select, insert on table public.reports to authenticated;

-- -----------------------------------------------------------------------------
-- 7. moments / orders 表：彻底锁死（仅 service_role 可访问）
-- -----------------------------------------------------------------------------
-- 说明：广场功能已砍（moments 不再使用），收费功能尚未上线（orders 暂不使用）。
--   两表已启用 RLS 且不创建任何 Policy，同时撤销 anon / authenticated 全部权限；
--   service_role 绕过 RLS 仍可正常访问。将来重新启用时再单独设计 RLS 策略。
revoke all on table public.moments from anon, authenticated;
revoke all on table public.orders  from anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. profiles 审核字段防篡改触发器（voice_status / account_status）
-- -----------------------------------------------------------------------------
-- 说明：
--   - 仅当 current_user IN ('authenticated', 'anon') 时生效，拦截客户端伪造审核状态。
--     用 current_user 而非 auth.role()：举报自动限制是 security definer 函数，
--     以 owner（postgres）身份更新 profiles，auth.role() 仍是举报者的 'authenticated'
--     会误拦自动限制；current_user 则能区分直连客户端与服务端函数。
--   - 后台审核通过 service_role / SQL Editor 执行，不受此触发器限制。
--   - 列类型提示：当前未知 voice_status / account_status 是 text 还是自定义 ENUM。
--     下方比较已统一使用 ::text，赋值使用字符串字面量；若实际列为 ENUM 类型，请确保
--     ENUM 已包含 'pending' / 'none' / 'active'，如遇到类型转换报错请改为显式强转
--     （例如 'pending'::public.<your_enum_type>）。

create or replace function public.guard_profile_moderation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.voice_url is not null and btrim(new.voice_url::text) <> '' then
        new.voice_status := 'pending';
      else
        new.voice_status := 'none';
      end if;
      new.account_status := 'active';
    elsif tg_op = 'UPDATE' then
      if new.voice_url::text is distinct from old.voice_url::text then
        new.voice_status := 'pending';
      else
        new.voice_status := old.voice_status;
      end if;
      new.account_status := old.account_status;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_moderation on public.profiles;
create trigger trg_guard_profile_moderation
  before insert or update on public.profiles
  for each row
  execute function public.guard_profile_moderation();

-- -----------------------------------------------------------------------------
-- 9. Storage `voices` 桶私有化与策略收紧
-- -----------------------------------------------------------------------------
-- 1048576 字节 = 1MB（15 秒语音足够）；仅允许常见音频 MIME 类型。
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

-- 删除旧的公开策略
drop policy if exists "voices_read"   on storage.objects;
drop policy if exists "voices_insert" on storage.objects;
drop policy if exists "voices_update" on storage.objects;

-- 新建策略（先 drop 确保可重复执行）
-- SELECT 说明：允许已登录用户为 voices 桶内任意语音生成 signed URL，满足产品可发现性；
-- anon 角色完全无法读取或签发。
drop policy if exists "voices_select_authenticated" on storage.objects;
create policy "voices_select_authenticated"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'voices');

-- INSERT / UPDATE / DELETE 均限制为只能操作自己 tg_id 顶层目录（<tg_id>/<filename>）。
drop policy if exists "voices_insert_own_folder" on storage.objects;
create policy "voices_insert_own_folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'voices'
    and (storage.foldername(name))[1] = public.current_tg_id()::text
  );

drop policy if exists "voices_update_own_folder" on storage.objects;
create policy "voices_update_own_folder"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'voices'
    and (storage.foldername(name))[1] = public.current_tg_id()::text
  )
  with check (
    bucket_id = 'voices'
    and (storage.foldername(name))[1] = public.current_tg_id()::text
  );

drop policy if exists "voices_delete_own_folder" on storage.objects;
create policy "voices_delete_own_folder"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'voices'
    and (storage.foldername(name))[1] = public.current_tg_id()::text
  );

-- =============================================================================
-- 10. 【可选 - 默认注释】旧数据迁移：profiles.voice_url 公开 URL 转相对路径
-- =============================================================================
-- 背景：
--   voices 桶私有化后，旧的公开 URL（https://<ref>.supabase.co/storage/v1/object/public/voices/...）
--   将无法直接访问。需剥离前缀保留桶内相对路径，供新版前端统一调用 createSignedUrl。
--   旧文件存放在桶根目录（如 <tg_id>_<timestamp>.webm），虽然不在 <tg_id>/ 子目录下，
--   但上方 voices_select_authenticated 允许 authenticated 为桶内任意路径签发 signed URL，
--   新版前端兼容该路径格式。
--
-- 建议先执行以下预览查询确认转换结果无误，再取消 UPDATE 注释执行：
--
-- SELECT
--   tg_id,
--   voice_url AS old_voice_url,
--   regexp_replace(
--     voice_url,
--     '^https?://[^/]+/storage/v1/object/public/voices/(.*)$',
--     '\1'
--   ) AS new_voice_path
-- FROM public.profiles
-- WHERE voice_url ~ '^https?://[^/]+/storage/v1/object/public/voices/';
--
-- 确认无误后取消下方注释执行（在 SQL Editor 以 postgres 执行不会触发防篡改触发器重置 voice_status）：
--
-- UPDATE public.profiles
-- SET voice_url = regexp_replace(
--   voice_url,
--   '^https?://[^/]+/storage/v1/object/public/voices/(.*)$',
--   '\1'
-- )
-- WHERE voice_url ~ '^https?://[^/]+/storage/v1/object/public/voices/';

-- =============================================================================
-- 11. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 6 张业务表的 RLS 开关状态（relrowsecurity 应全部为 true）：
-- SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relname IN ('profiles', 'signals', 'voice_listens', 'reports', 'moments', 'orders')
-- ORDER BY c.relname;
--
-- 2) 检查 public 业务表及 storage.objects 的所有 RLS 策略：
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE (schemaname = 'public'
--        AND tablename IN ('profiles', 'signals', 'voice_listens', 'reports', 'moments', 'orders'))
--    OR (schemaname = 'storage' AND tablename = 'objects')
-- ORDER BY schemaname, tablename, policyname;
--
-- 3) 检查 voices 存储桶配置（public 应为 false，file_size_limit 为 1048576）：
-- SELECT id, name, public, file_size_limit, allowed_mime_types
-- FROM storage.buckets
-- WHERE id = 'voices';
