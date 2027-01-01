-- =============================================================================
-- ！！！！！！！！！！！！！！！！！！  高危警告  ！！！！！！！！！！！！！！！！！！
--
--   本脚本是 SoulSpace 网关模式迁移（20270101_gateway_schema.sql）的【紧急回滚脚本】！
--   执行本脚本等于【重新敞开所有数据大门】：
--     1. 将删除全部新建的 soul_* 表（soul_profiles / soul_signals / soul_voice_listens /
--        soul_reports / soul_blocks），网关模式上线后产生的新数据将永久丢失！
--     2. 旧表（profiles / moments / signals / voice_listens / reports / orders）将关闭
--        RLS 并恢复 anon / authenticated 全表权限（【重新裸奔】），但【不会删除任何旧数据】！
--     3. voices 存储桶将恢复为公开（public = true），并重建公开的 voices_read /
--        voices_insert / voices_update 策略，anon 可随意读取、上传与覆盖语音！
--
--   【仅限】网关上线后出现严重故障且必须紧急退回旧版本时使用！
--   执行前如需保留新表数据，请先导出备份 soul_* 表。
--
-- 文件：supabase/migrations/20270101_gateway_schema_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 删除举报自动限制触发器与函数
-- -----------------------------------------------------------------------------
drop trigger if exists trg_soul_auto_restrict_on_reports on public.soul_reports;
drop function if exists public.soul_auto_restrict_on_reports();

-- -----------------------------------------------------------------------------
-- 2. 删除新建的 soul_* 业务表（按外键依赖顺序，不影响任何旧表与旧数据）
-- -----------------------------------------------------------------------------
drop table if exists public.soul_signals;
drop table if exists public.soul_voice_listens;
drop table if exists public.soul_reports;
drop table if exists public.soul_blocks;
drop table if exists public.soul_profiles;

-- -----------------------------------------------------------------------------
-- 3. 回滚旧表 RLS 与权限（高危：等于重新敞开旧表！不删表、不删旧数据）
-- -----------------------------------------------------------------------------
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['profiles', 'moments', 'signals', 'voice_listens', 'reports', 'orders']
  loop
    if to_regclass(format('public.%I', v_tbl)) is not null then
      execute format('alter table public.%I disable row level security', v_tbl);
      execute format('grant all on table public.%I to anon, authenticated', v_tbl);
    end if;
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 回滚 voices 存储桶为公开，并重建旧公开策略（高危：等于重新敞开存储桶！）
-- -----------------------------------------------------------------------------
update storage.buckets
set
  public = true,
  file_size_limit = null,
  allowed_mime_types = null
where id = 'voices';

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
