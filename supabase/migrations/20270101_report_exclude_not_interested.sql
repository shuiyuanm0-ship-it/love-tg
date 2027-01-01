-- =============================================================================
-- SoulSpace 举报自动限制规则调整：排除「不感兴趣」（M7）
-- 文件：supabase/migrations/20270101_report_exclude_not_interested.sql
-- =============================================================================
--
-- 【说明】
--   - 原触发器 public.soul_auto_restrict_on_reports() 统计近 30 天所有举报原因。
--   - 本次调整（M7）：「不感兴趣」仅记录并对举报人隐藏对方，不计入 3 人自动限制计数；
--     只有违规类举报（reason <> '不感兴趣'）计入 30 天内 >= 3 个不同举报人自动置为
--     'restricted'（且不覆盖已 'banned' 账号）。
--   - 本脚本为增量迁移（不修改已执行的 20270101_gateway_schema.sql），幂等可重复执行。
-- =============================================================================

create or replace function public.soul_auto_restrict_on_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_distinct_reporters bigint;
begin
  -- 「不感兴趣」仅作个人屏蔽记录，不触发也不计入自动限制
  if new.reason = '不感兴趣' then
    return new;
  end if;

  select count(distinct r.reporter_tg_id)
  into v_distinct_reporters
  from public.soul_reports r
  where r.target_tg_id = new.target_tg_id
    and r.reason is distinct from '不感兴趣'
    and r.created_at >= now() - interval '30 days';

  if v_distinct_reporters >= 3 then
    update public.soul_profiles
    set account_status = 'restricted',
        updated_at     = now()
    where tg_id = new.target_tg_id
      and account_status = 'active';
  end if;

  return new;
end;
$$;

revoke all on function public.soul_auto_restrict_on_reports() from public, anon, authenticated;

drop trigger if exists trg_soul_auto_restrict_on_reports on public.soul_reports;
create trigger trg_soul_auto_restrict_on_reports
  after insert on public.soul_reports
  for each row
  execute function public.soul_auto_restrict_on_reports();

-- =============================================================================
-- 【验证查询 - 注释形式，可在 SQL Editor 选中单独执行】
-- =============================================================================
-- 1) 检查触发器函数定义是否已包含排除 '不感兴趣' 条件：
-- SELECT pg_get_functiondef('public.soul_auto_restrict_on_reports()'::regprocedure);
--
-- 2) 检查触发器仍挂载在 public.soul_reports 上：
-- SELECT t.tgname AS trigger_name, c.relname AS table_name, p.proname AS function_name
-- FROM pg_trigger t
-- JOIN pg_class c ON c.oid = t.tgrelid
-- JOIN pg_proc p ON p.oid = t.tgfoid
-- WHERE NOT t.tgisinternal
--   AND t.tgname = 'trg_soul_auto_restrict_on_reports';
