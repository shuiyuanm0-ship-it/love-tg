-- =============================================================================
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !!!  DO NOT RUN - 已废弃（DEPRECATED）                                    !!!
-- !!!                                                                       !!!
-- !!!  原因：本脚本依赖已废弃的 20270101_security_phase2.sql（public.current_tg_id
-- !!!  及旧 profiles/reports 表结构），与当前 Edge Function 网关模式不兼容。  !!!
-- !!!                                                                       !!!
-- !!!  拉黑表与举报自动限制已整合至新迁移脚本：                              !!!
-- !!!    supabase/migrations/20270101_gateway_schema.sql                    !!!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- =============================================================================
--
-- =============================================================================
-- SoulSpace 安全功能增补脚本（拉黑闭环 / 举报自动限制 / 邀请与通知骨架）
-- 文件：supabase/migrations/20270101_safety_features.sql
-- =============================================================================
--
-- 【用途与生效范围】
--   立即生效：
--     1. public.blocks 表与 RLS：用户拉黑闭环（对方无感知，前端过滤星球/盲盒/信号）。
--     2. public.auto_restrict_on_reports() 与触发器：近 30 天内收到 >= 3 个不同
--        举报人的举报时，自动将目标用户 profiles.account_status 从 'active' 置为 'restricted'。
--   仅骨架（本阶段不生效）：
--     3. public.referrals 与 public.points_ledger 表与只读 RLS：邀请奖励数据结构骨架，
--        本阶段不开放写入、不发奖。
--     4. Bot 通知设计注释段：仅保留设计与注释掉的触发器示例，本阶段不启用、不部署。
--
-- 【前置条件】
--   - 必须先成功执行 supabase/migrations/20270101_security_phase2.sql
--     （本脚本依赖其中创建的 public.current_tg_id() 辅助函数）。
--   - 请在 Supabase Dashboard -> SQL Editor 中以 postgres（或数据库 owner）角色执行。
--
-- 【注意事项】
--   - 本脚本对表、策略、函数、触发器均采用幂等写法（IF NOT EXISTS / DROP IF EXISTS /
--     CREATE OR REPLACE），可安全重复执行。
--   - 回滚脚本见：supabase/migrations/20270101_safety_features_rollback.sql
--     （注意：回滚会 DROP blocks 表，导致已有拉黑数据永久丢失）。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 拉黑闭环：public.blocks 表与 RLS（立即生效）
-- -----------------------------------------------------------------------------
-- 设计说明：
--   - 拉黑对方无感知：RLS 策略严格限制仅 blocker_tg_id = public.current_tg_id()
--     可查/增/删，被拉黑方无法查到自己被谁拉黑。
--   - 前端在拉取星球、盲盒、信号列表时，读取当前用户的 blocks 列表并据此过滤被拉黑用户。
--   - check (blocker_tg_id <> blocked_tg_id) 防止自己拉黑自己。

create table if not exists public.blocks (
  blocker_tg_id bigint not null,
  blocked_tg_id bigint not null,
  created_at timestamptz default now(),
  primary key (blocker_tg_id, blocked_tg_id),
  check (blocker_tg_id <> blocked_tg_id)
);

alter table public.blocks enable row level security;

drop policy if exists "blocks_select_own" on public.blocks;
create policy "blocks_select_own"
  on public.blocks
  for select
  to authenticated
  using (blocker_tg_id = public.current_tg_id());

drop policy if exists "blocks_insert_own" on public.blocks;
create policy "blocks_insert_own"
  on public.blocks
  for insert
  to authenticated
  with check (blocker_tg_id = public.current_tg_id());

drop policy if exists "blocks_delete_own" on public.blocks;
create policy "blocks_delete_own"
  on public.blocks
  for delete
  to authenticated
  using (blocker_tg_id = public.current_tg_id());

-- 不为 blocks 创建 UPDATE 策略（拉黑关系只有新增与取消删除）。

revoke all on table public.blocks from anon, authenticated;
grant select, insert, delete on table public.blocks to authenticated;

-- -----------------------------------------------------------------------------
-- 2. 举报自动限制：public.auto_restrict_on_reports() 与触发器（立即生效）
-- -----------------------------------------------------------------------------
-- 业务行为说明：
--   - 当某用户（new.target_tg_id）在近 30 天内被 >= 3 个不同举报人（distinct reporter_tg_id）
--     举报时，触发器自动将其 profiles.account_status 从 'active' 更新为 'restricted'。
--   - restricted 用户不再出现在匹配池（前端匹配查询仅拉取 account_status = 'active'），
--     但已有会话不受影响（避免一刀切中断正常对话，等待人工复核裁决）。
--
-- 防刷与局限说明：
--   - 同一 reporter_tg_id 在 30 天内多次举报同一目标只计 1 次（count(distinct reporter_tg_id)），
--     至少需要 3 个不同 Telegram 账号举报才会触发限制。
--   - 仍存在被 3 个以上小号协同恶意举报滥用的可能，因此自动限制仅置为 'restricted'
--     而非直接封禁（'banned'），且可通过下方人工复核流程恢复为 'active'。
--
-- 人工复核流程（在 Supabase SQL Editor 或使用 service_role 执行）：
--   1) 查看当前处于 restricted 状态的用户：
--        SELECT tg_id, name, account_status, last_active_at
--        FROM public.profiles
--        WHERE account_status = 'restricted'
--        ORDER BY last_active_at DESC;
--   2) 查看指定用户的近 30 天举报明细（核实举报人分布、原因与时间聚集度）：
--        SELECT *
--        FROM public.reports
--        WHERE target_tg_id = <目标tg_id>
--          AND created_at >= now() - interval '30 days'
--        ORDER BY created_at DESC;
--   3) 人工裁决：
--      - 确认为恶意违规 -> 置为封禁：
--          UPDATE public.profiles SET account_status = 'banned' WHERE tg_id = <目标tg_id>;
--      - 确认为误报或小号恶意刷举报 -> 恢复正常：
--          UPDATE public.profiles SET account_status = 'active' WHERE tg_id = <目标tg_id>;
--        （注：若误报恢复后 30 天内再次被新账号举报，由于历史举报记录仍在 30 天窗口内，
--          可能会再次触发限制；必要时可由运营记录白名单或清理确认属恶意刷量的无效举报行。）
--
-- 【重要执行风险与兼容提醒】
--   1) 若 public.profiles.account_status 为自定义 ENUM 类型，请先确认枚举值包含 'restricted'。
--   2) phase2 的 trg_guard_profile_moderation 已改用 current_user 判断（非 auth.role()），
--      本函数为 SECURITY DEFINER 以 owner 身份更新 profiles，不会被防篡改触发器误拦；
--      上线前仍建议用 3 个测试账号实测一遍自动限制是否生效。

create or replace function public.auto_restrict_on_reports()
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
  from public.reports r
  where r.target_tg_id = new.target_tg_id
    and r.created_at >= now() - interval '30 days';

  if v_distinct_reporters >= 3 then
    update public.profiles
    set account_status = 'restricted'
    where tg_id = new.target_tg_id
      and account_status = 'active';
  end if;

  return new;
end;
$$;

revoke all on function public.auto_restrict_on_reports() from public;

drop trigger if exists trg_auto_restrict_on_reports on public.reports;
create trigger trg_auto_restrict_on_reports
  after insert on public.reports
  for each row
  execute function public.auto_restrict_on_reports();

-- -----------------------------------------------------------------------------
-- 3. 邀请奖励骨架：public.referrals / public.points_ledger（本阶段不生效）
-- -----------------------------------------------------------------------------
-- 设计说明（本阶段仅建表与只读 RLS，不发奖）：
--   - 入口归因：Telegram Mini App 通过 start_param=inv_<inviter_tg_id> 传递邀请人，
--     前端本阶段仅暂存待归因参数，不直接写库。
--   - 权限边界：两张表均禁止客户端 INSERT / UPDATE / DELETE，仅允许 authenticated
--     用户 SELECT 与自己相关的记录；将来统一由 Edge Function 使用 service_role 写入。
--   - 防刷号门槛：将来由服务端验证邀请关系与真实活跃——被邀请人必须完成语音名片录制，
--     且语音名片被他人真实收听过，才将 referrals.rewarded 置为 true 并向 points_ledger 入账。
--   - 具体积分/权益奖励规则待 AB 拍板，本阶段不发奖。

create table if not exists public.referrals (
  inviter_tg_id bigint not null,
  invitee_tg_id bigint primary key,
  created_at timestamptz default now(),
  rewarded boolean not null default false,
  check (inviter_tg_id <> invitee_tg_id)
);

create table if not exists public.points_ledger (
  id bigint generated always as identity primary key,
  tg_id bigint not null,
  delta int not null,
  reason text not null,
  created_at timestamptz default now()
);

alter table public.referrals     enable row level security;
alter table public.points_ledger enable row level security;

drop policy if exists "referrals_select_own" on public.referrals;
create policy "referrals_select_own"
  on public.referrals
  for select
  to authenticated
  using (
    inviter_tg_id = public.current_tg_id()
    or invitee_tg_id = public.current_tg_id()
  );

drop policy if exists "points_ledger_select_own" on public.points_ledger;
create policy "points_ledger_select_own"
  on public.points_ledger
  for select
  to authenticated
  using (tg_id = public.current_tg_id());

-- 不为 referrals / points_ledger 创建 INSERT / UPDATE / DELETE 策略。

revoke all on table public.referrals     from anon, authenticated;
grant select on table public.referrals   to authenticated;

revoke all on table public.points_ledger   from anon, authenticated;
grant select on table public.points_ledger to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Bot 通知骨架设计（本阶段不启用，SQL 全部注释）
-- -----------------------------------------------------------------------------
-- 设计说明：
--   - 触发源：通过 Supabase Database Webhook 或 pg_net 扩展，在 public.voice_listens
--     与 public.signals 发生 INSERT 时，异步 POST 调用 Edge Function `notify`
--     （骨架见 supabase/functions/notify/index.ts）。
--   - 鉴权方式：请求头携带 x-webhook-secret，由 Edge Function 与环境变量
--     NOTIFY_WEBHOOK_SECRET 做常量时间比对；Edge Function 使用 TELEGRAM_BOT_TOKEN
--     调用 Telegram Bot API sendMessage。
--   - Telegram 平台限制：目标用户必须先向 @love_match_2026_bot 发送过 /start，否则 Bot API
--     会返回 403（bot can't initiate conversation with a user）。
--   - 防骚扰限频（正式启用前必做）：同一接收者每小时最多发送 1 条聚合通知
--     （例如“近 1 小时有 N 位小伙伴听了你的声音 / 发来了信号”），避免频繁推送导致用户屏蔽 Bot。
--
-- 以下触发器 SQL 仅作后续阶段参考，当前全部注释掉不启用：
--
-- -- 需先确认已启用 pg_net 扩展，并从 Vault 读取密钥而非硬编码：
-- -- CREATE OR REPLACE FUNCTION public.enqueue_bot_notification()
-- -- RETURNS trigger
-- -- LANGUAGE plpgsql
-- -- SECURITY DEFINER
-- -- SET search_path = ''
-- -- AS $$
-- -- BEGIN
-- --   -- TODO(下一阶段):
-- --   --   1. 检查限频表（同一接收者 1 小时内是否已发送过通知）。
-- --   --   2. 调用 net.http_post(
-- --   --        url     := 'https://<project-ref>.supabase.co/functions/v1/notify',
-- --   --        headers := jsonb_build_object(
-- --   --          'Content-Type', 'application/json',
-- --   --          'x-webhook-secret', '<from_vault>'
-- --   --        ),
-- --   --        body    := jsonb_build_object(
-- --   --          'tg_id', <receiver_tg_id>,
-- --   --          'text',  '<aggregated_message>'
-- --   --        )
-- --   --      );
-- --   RETURN NEW;
-- -- END;
-- -- $$;
-- --
-- -- DROP TRIGGER IF EXISTS trg_notify_on_voice_listen ON public.voice_listens;
-- -- CREATE TRIGGER trg_notify_on_voice_listen
-- --   AFTER INSERT ON public.voice_listens
-- --   FOR EACH ROW
-- --   EXECUTE FUNCTION public.enqueue_bot_notification();
-- --
-- -- DROP TRIGGER IF EXISTS trg_notify_on_signal ON public.signals;
-- -- CREATE TRIGGER trg_notify_on_signal
-- --   AFTER INSERT ON public.signals
-- --   FOR EACH ROW
-- --   EXECUTE FUNCTION public.enqueue_bot_notification();

-- =============================================================================
-- 5. 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查 blocks / referrals / points_ledger 的 RLS 开关状态（relrowsecurity 应全部为 true）：
-- SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relname IN ('blocks', 'referrals', 'points_ledger')
-- ORDER BY c.relname;
--
-- 2) 检查 blocks（及 referrals / points_ledger）的 RLS 策略：
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('blocks', 'referrals', 'points_ledger')
-- ORDER BY tablename, policyname;
--
-- 3) 检查举报自动限制触发器与函数是否存在：
-- SELECT t.tgname AS trigger_name, c.relname AS table_name, p.proname AS function_name, p.prosecdef AS security_definer
-- FROM pg_trigger t
-- JOIN pg_class c ON c.oid = t.tgrelid
-- JOIN pg_proc p ON p.oid = t.tgfoid
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND NOT t.tgisinternal
--   AND t.tgname = 'trg_auto_restrict_on_reports';
