# SoulSpace Supabase 后端说明（Edge Function 网关模式）

## 架构概览

SoulSpace 后端采用 **Edge Function 单端点网关模式**（`telegram-api`）：

- 前端不再直连 PostgREST，也不再使用自签 JWT。
- 前端所有业务请求统一发送至 `POST /functions/v1/telegram-api`，请求体携带 `{ initData, action, payload }`。
- 网关每次请求使用 `TELEGRAM_BOT_TOKEN` 按 Telegram 官方 HMAC-SHA256 算法校验 `initData` 签名与时效，验签失败统一返回 `401`。
- 验签通过后，网关通过 Supabase 运行时自动注入的 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` 访问新建的 `soul_*` 业务表与私有 `voices` 存储桶。
- 所有 `soul_*` 新表与线上旧表均开启 RLS 且撤销 `anon` / `authenticated` 全部权限，外部无法绕过网关直接访问数据库或存储桶。

---

## 为什么废弃旧方案（`telegram-auth` + HS256 JWT + 直连 RLS）

旧目录 `supabase/functions/telegram-auth/` 已删除，旧迁移脚本 `20270101_security_phase2.sql`、`20270101_safety_features.sql` 及其回滚脚本已标记 `DO NOT RUN`（保留文件供审计参考），原因如下：

1. **旧表结构不匹配**：线上既有 `profiles` / `signals` / `voice_listens` / `reports` / `moments` / `orders` 表的实际列定义与当前业务模型完全对不上，直接在其上做列级 GRANT 或触发器会报错。
2. **JWT 体系已迁移非对称 ECC**：Supabase 项目 JWT 签名已迁移至非对称 ECC，继续自签 HS256 JWT 并依赖 `SUPABASE_JWT_SECRET` 不可靠。

因此修正为：保留并锁死旧表（不删表、不删旧数据），新建干净的 `soul_*` 表组，全部业务收口至 `telegram-api` 网关。

---

## Secrets 配置

只需手动配置 **1 个 Secret**：

| Secret 名称 | 是否手动配置 | 说明 |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | **是** | `@love_match_2026_bot` 的 Bot Token（向 `@BotFather` 获取，切勿写入代码仓库）。 |
| `SUPABASE_URL` | 自动注入 | Supabase Edge Function 运行时自动提供，无需手动设置。 |
| `SUPABASE_SERVICE_ROLE_KEY` | 自动注入 | Supabase Edge Function 运行时自动提供，无需手动设置。 |

> 不再需要 `SUPABASE_JWT_SECRET`。

---

## 部署与迁移步骤

### 1. 记录旧表行数（执行 SQL 前必做）

在 Supabase Dashboard -> **SQL Editor** 运行以下查询并存档，确认旧表数据零丢失：

```sql
SELECT 'profiles'      AS tbl, count(*) AS cnt FROM public.profiles
UNION ALL
SELECT 'moments'       AS tbl, count(*) AS cnt FROM public.moments
UNION ALL
SELECT 'signals'       AS tbl, count(*) AS cnt FROM public.signals
UNION ALL
SELECT 'voice_listens' AS tbl, count(*) AS cnt FROM public.voice_listens
UNION ALL
SELECT 'reports'       AS tbl, count(*) AS cnt FROM public.reports
UNION ALL
SELECT 'orders'        AS tbl, count(*) AS cnt FROM public.orders;
```

### 2. 执行网关模式数据库迁移

在 SQL Editor 中执行 [20270101_gateway_schema.sql](migrations/20270101_gateway_schema.sql)，完成后运行脚本第 10 节的验证查询，核对：

- 5 张新表（`soul_profiles`、`soul_signals`、`soul_voice_listens`、`soul_reports`、`soul_blocks`）与 6 张旧表 `relrowsecurity` 均为 `true`；
- 新表无任何 `anon` / `authenticated` 策略；
- `voices` 桶 `public = false`、`file_size_limit = 1048576`、`allowed_mime_types` 已生效，且旧公开策略已删除；
- 举报自动限制触发器 `trg_soul_auto_restrict_on_reports` 已创建。

### 3. 设置 Secret 并部署 Edge Function

```bash
# 设置唯一需要手动配置的 Secret
supabase secrets set TELEGRAM_BOT_TOKEN=<your_telegram_bot_token>

# 部署网关函数（supabase/config.toml 已配置 verify_jwt = false）
supabase functions deploy telegram-api
```

---

## 网关接口契约

- **Endpoint**：`POST /functions/v1/telegram-api`
- **CORS**：仅允许 `Origin: https://shuiyuanm0-ship-it.github.io`（无 `Origin` 允许，其他 `Origin` 返回 `403`）；支持 `OPTIONS` 预检。
- **请求体（JSON）**：`{ "initData": "<Telegram WebApp initData, <=16KB>", "action": "<action_name>", "payload": { ... } }`
- **响应体（JSON）**：
  - 成功：`{ "ok": true, "data": ... }`
  - 失败：`{ "ok": false, "error": "<error_code>" }`（不泄露内部细节；验签失败统一 `401`，触发单实例内存限频返回 `429`）

### 支持的 Actions

| Action | 说明 |
| --- | --- |
| `get_me` | 获取当前用户 `soul_profiles`（不含 `tg_username`），未建档返回 `null`。 |
| `save_profile` | 创建或更新个人档案；校验长度/枚举/`tags<=4`；`tg_username` 仅取验签结果；`voice_path` 必须以 `<tg_id>/` 开头且变更时重置 `voice_status='pending'`；拒绝客户端传入 `voice_status`/`account_status`。 |
| `get_pool` | 获取匹配池（仅 `account_status='active'`、排除本人与双向拉黑、`limit<=30`、不返回 `tg_username`、仅 `voice_status='approved'` 返回 `voice_path`）。 |
| `send_signal` | 发送信号（对方存在且 `active`、双向未拉黑、`content` 1..500 字、通过服务端 `guard-core.js` 风控拦截）。 |
| `get_signals` | 获取与本人相关的信号（`limit<=100`、排除双向拉黑、附对方 `peer: { tg_id, name, avatar, city }`）。 |
| `mark_read` | 将指定发送者发给我的未读信号标为已读（仅更新 `receiver_tg_id = 本人`）。 |
| `record_listen` | 记录收听他人语音（`upsert` 去重）。 |
| `get_listens` | 获取谁听过我的声音（`target_tg_id = 本人`，排除双向拉黑，附听众基础资料）。 |
| `report` | 举报用户（`reason` 白名单校验，`upsert` 去重；30 天内 >= 3 个不同用户举报由数据库触发器自动置 `restricted`，不覆盖 `banned`）。 |
| `block` / `unblock` / `get_blocks` | 拉黑、取消拉黑、查询本人拉黑列表。 |
| `create_voice_upload` | 校验音频 `ext`/`mime` 白名单，生成 `<tg_id>/<ts>.<ext>` 并签发 `createSignedUploadUrl`。 |
| `sign_voices` | 批量签发语音播放 signed URL（`paths<=31`，仅签本人录音，或 `active` + `approved` + 非拉黑且路径与库一致的他人录音）。 |

---

## 人工复核与紧急回滚

### 人工复核受限账号与待审语音

```sql
-- 查看待人工复核的受限账号
SELECT tg_id, name, account_status, last_active_at
FROM public.soul_profiles
WHERE account_status = 'restricted'
ORDER BY last_active_at DESC;

-- 查看待审核语音
SELECT tg_id, name, voice_path, voice_sec, updated_at
FROM public.soul_profiles
WHERE voice_status = 'pending'
ORDER BY updated_at ASC;

-- 审核通过 / 驳回语音
UPDATE public.soul_profiles SET voice_status = 'approved', updated_at = now() WHERE tg_id = <tg_id>;
UPDATE public.soul_profiles SET voice_status = 'rejected', updated_at = now() WHERE tg_id = <tg_id>;

-- 封禁 / 恢复账号
UPDATE public.soul_profiles SET account_status = 'banned', updated_at = now() WHERE tg_id = <tg_id>;
UPDATE public.soul_profiles SET account_status = 'active', updated_at = now() WHERE tg_id = <tg_id>;
```

### 紧急回滚

> **高危警告**：执行 [20270101_gateway_schema_rollback.sql](migrations/20270101_gateway_schema_rollback.sql) 会删除新建的 `soul_*` 表、关闭旧表 RLS 并恢复 `anon` 全表权限、重新公开 `voices` 桶（等于重新敞开所有数据大门），但**不会删除任何旧表或旧数据**。仅在严重线上故障必须退回旧版时使用。
