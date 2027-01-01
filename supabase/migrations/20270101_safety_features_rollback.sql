-- =============================================================================
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- !!!  DO NOT RUN - 已废弃（DEPRECATED）                                    !!!
-- !!!                                                                       !!!
-- !!!  本脚本对应已废弃的 20270101_safety_features.sql。                     !!!
-- !!!  当前已全面替换为 Edge Function 网关模式，请改用：                     !!!
-- !!!    supabase/migrations/20270101_gateway_schema_rollback.sql           !!!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- =============================================================================
--
-- =============================================================================
-- ！！！！！！！！！！！！！！！！！！  数据丢失警告  ！！！！！！！！！！！！！！！！！！
--
--   本脚本是 SoulSpace 安全功能增补脚本（20270101_safety_features.sql）的回滚脚本！
--   执行本脚本将会：
--     1. 永久删除 public.blocks 表 —— 【所有用户的拉黑数据将会永久丢失，无法恢复】！
--     2. 永久删除 public.referrals 与 public.points_ledger 表及其内数据。
--     3. 删除举报自动限制触发器 trg_auto_restrict_on_reports 及函数 auto_restrict_on_reports()。
--
--   执行前如已有线上拉黑记录，请务必先导出备份 public.blocks 表！
--   注：本脚本不会回滚 20270101_security_phase2.sql 的 6 表 RLS 与 voices 桶配置，
--   也不会自动恢复此前已被置为 account_status = 'restricted' 的用户（需按需人工处理）。
--
-- 文件：supabase/migrations/20270101_safety_features_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 删除举报自动限制触发器与函数
-- -----------------------------------------------------------------------------
drop trigger if exists trg_auto_restrict_on_reports on public.reports;
drop function if exists public.auto_restrict_on_reports();

-- -----------------------------------------------------------------------------
-- 2. 删除拉黑表与邀请奖励骨架表（级联清理对应 RLS 策略）
-- -----------------------------------------------------------------------------
drop policy if exists "blocks_select_own"        on public.blocks;
drop policy if exists "blocks_insert_own"        on public.blocks;
drop policy if exists "blocks_delete_own"        on public.blocks;
drop table  if exists public.blocks;

drop policy if exists "referrals_select_own"     on public.referrals;
drop table  if exists public.referrals;

drop policy if exists "points_ledger_select_own" on public.points_ledger;
drop table  if exists public.points_ledger;
