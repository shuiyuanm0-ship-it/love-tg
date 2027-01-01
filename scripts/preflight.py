#!/usr/bin/env python3
"""YinThan 部署前/后一键自检（2027-01-01 真机坑固化）。

托管说明：
  - Supabase Edge Function 与 Storage 公开桶强制 Content-Type:text/plain + CSP sandbox，无法渲染 HTML；
  - GitHub Pages 在缅甸/代理环境偶发 ERR_CONNECTION_CLOSED；
  - 前端打包为单文件 HTML（弱网少断），主入口托管于 Cloudflare Pages yinthan.pages.dev/start，GitHub Pages 备份
    （由 gateway-core.js MINI_APP_URL 定义）。
  - rawcdn.githack.com 有 "One more step" 中间页，禁止用作入口；长期迁 Cloudflare Pages。

每次部署网关或前端后、喊 AB 真机测试前，必须跑通本脚本（全绿才算部署完成）。
覆盖真机踩过的坑：
  1. standalone 网关构建无重复声明
  2. diag 深检：bot 身份 / env 注入 / service client 查库 / get_me 列形 / storage bucket / 已脱敏
     （坑：Management API 建表不自动给 service_role 授权，get_me 500）
  3. soul_* 表 service_role 授权齐全 + storage 私有桶核对
  4. 假 initData（Origin=github.io）必须 401（CORS 放行入口 origin 且验签拒绝）
  5. 前端版本号核对：本地 index.html 的 app-version meta 与线上主入口 ENTRY
     （200 + text/html + 含 YinThan 与版本号）及 Pages 备份一致
  6. 机器人菜单按钮 URL：经 mod_bot_setup 回读 getChatMenuButton，
     确认 menu.url == ENTRY 且 menu.text == "YinThan"

任一失败打印 FAIL 原因并以非零退出。密钥全程走 Secure Vault surrogate，
本脚本不读、不打印任何密钥值。
"""
import json
import shutil
import subprocess
import tempfile
import re
import sys
import urllib.request
import urllib.error
from pathlib import Path

REF = "qwccxhjmltkvpbhimhkr"
GATEWAY = f"https://{REF}.supabase.co/functions/v1/telegram-api"
PAGES = "https://shuiyuanm0-ship-it.github.io/love-tg"
BOT_USERNAME = "YinThanBot"
TABLES = ["soul_profiles", "soul_signals", "soul_voice_listens",
          "soul_reports", "soul_blocks", "soul_greets"]
NEED_PRIVS = {"SELECT", "INSERT", "UPDATE", "DELETE"}
REPO = Path(__file__).resolve().parent.parent
HOME = Path.home()


def load_entry_url():
    gw = (REPO / "supabase/functions/_shared/gateway-core.js").read_text(encoding="utf-8")
    m = re.search(r'export\s+const\s+MINI_APP_URL\s*=\s*["\']([^"\']+)["\']', gw)
    if not m:
        raise RuntimeError("无法从 gateway-core.js 解析 MINI_APP_URL")
    return m.group(1)


ENTRY = load_entry_url()

total_checks = 0
failures = []


def check(name, ok, detail=""):
    global total_checks
    total_checks += 1
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ({detail})" if detail else ""))
    if not ok:
        failures.append(name)


def http(url, data=None, headers=None):
    h = {"User-Agent": "soulspace-preflight/1.0"}
    h.update(headers or {})
    last = None
    for _ in range(3):
        req = urllib.request.Request(url, data=data, headers=h)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                resp_headers = {k.lower(): v for k, v in r.headers.items()}
                return r.status, resp_headers, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            resp_headers = (
                {k.lower(): v for k, v in e.headers.items()} if e.headers else {}
            )
            try:
                return e.code, resp_headers, e.read().decode("utf-8", "replace")
            except Exception as read_err:  # 代理分块响应偶发 IncompleteRead，用已读部分
                partial = getattr(read_err, "partial", b"") or b""
                return e.code, resp_headers, partial.decode("utf-8", "replace")
        except Exception as e:  # 代理偶发断连，重试
            last = e
    raise last


def check_diag():
    status, _headers, body = http(GATEWAY + "?diag=1")
    try:
        d = json.loads(body)
    except Exception:
        check("diag 深检", False, f"HTTP {status} 非 JSON")
        return
    deep = d.get("deep") or {}
    # 兼容两种格式：旧版 deep.profiles_count.ok / 新版 checks 布尔
    checks = d.get("checks") or {}
    def sub(key):
        if key in checks:
            return bool(checks[key])
        v = deep.get(key)
        return bool(v and v.get("ok"))
    diag_bot = (d.get("bot") or {}).get("username") or ""
    check("diag: bot 身份", diag_bot == BOT_USERNAME,
          diag_bot if diag_bot == BOT_USERNAME
          else f"期望 {BOT_USERNAME}，网关实际 {diag_bot or '未知'}（AB 需更新 Supabase Secret TELEGRAM_BOT_TOKEN）")
    check("diag: env 注入", sub("env") if "env" in checks else
          all((d.get("env") or {}).get(k, {}).get("present")
              for k in ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]))
    check("diag: service client 查库", sub("profiles_count"))
    check("diag: get_me 列形查询", sub("get_me_shape"))
    check("diag: storage bucket (voices + avatars)", sub("buckets"))
    # 脱敏红线：diag 不许再返回 token 长度 / env 细节
    leak = "token_len" in d or "env" in d
    check("diag: 已脱敏（无 token_len/env 细节）", not leak,
          "仍返回敏感细节，需部署脱敏版" if leak else "")


def check_grants():
    sys.path.insert(0, str(HOME / "workspace/custom-connectors/custom.supabase/bin"))
    from supabase_mgmt import call
    q = ("select table_name, privilege_type from information_schema.role_table_grants "
         "where grantee='service_role' and table_schema='public' "
         "and table_name like 'soul_%'")
    status, body = call("POST", f"/v1/projects/{REF}/database/query", {"query": q})
    if status not in (200, 201):
        check("service_role 授权", False, f"Management API HTTP {status}")
        return
    grants = {}
    for row in json.loads(body):
        grants.setdefault(row["table_name"], set()).add(row["privilege_type"])
    for t in TABLES:
        missing = NEED_PRIVS - grants.get(t, set())
        check(f"service_role 授权 {t}", not missing,
              f"缺 {sorted(missing)}，执行 grant all on {t} to service_role" if missing else "")


def check_buckets():
    sys.path.insert(0, str(HOME / "workspace/custom-connectors/custom.supabase/bin"))
    from supabase_mgmt import call
    q = ("select id, public, file_size_limit from storage.buckets "
         "where id in ('voices', 'avatars')")
    status, body = call("POST", f"/v1/projects/{REF}/database/query", {"query": q})
    if status not in (200, 201):
        check("storage 私有桶核对", False, f"Management API HTTP {status}")
        return
    by_id = {row["id"]: row for row in json.loads(body)}
    for b in ("voices", "avatars"):
        row = by_id.get(b)
        ok = bool(row and row.get("public") is False and (row.get("file_size_limit") or 0) <= 1048576)
        check(f"storage 私有桶 {b}", ok,
              "缺失或非私有/超1MB" if not ok else f"public=false, limit={row.get('file_size_limit')}")


def check_fake_initdata():
    payload = json.dumps({
        "initData": "user=%7B%22id%22%3A12345%7D&auth_date=1700000000&hash="
                    + "0" * 64,
        "action": "get_me", "payload": {},
    }).encode()
    for origin in ("https://yinthan.pages.dev",
                   "https://shuiyuanm0-ship-it.github.io"):
        status, _headers, _body = http(GATEWAY, data=payload, headers={
            "Content-Type": "application/json",
            "Origin": origin,
        })
        check(f"假 initData 被拒（{origin} Origin）", status == 401, f"HTTP {status}")


def check_pages_version():
    local = (REPO / "index.html").read_text(encoding="utf-8")
    m = re.search(
        r'<meta\s+name=["\']app-version["\']\s+content=["\']([^"\']+)["\']',
        local,
    )
    v = m.group(1) if m else ""
    check("本地 index.html 版本号", bool(v), v or "缺少 app-version meta")
    if not v:
        return

    status, headers, body = http(ENTRY)
    ct = headers.get("content-type", "")
    entry_ok = (
        status == 200
        and "text/html" in ct.lower()
        and "YinThan" in body
        and v in body
    )
    check(
        f"线上入口 ENTRY 版本={v}",
        entry_ok,
        f"HTTP {status}, Content-Type={ct or '无'}, has_brand={'YinThan' in body}, has_ver={v in body}",
    )

    for page in ["index.html", "start.html"]:
        p_status, _p_headers, p_body = http(f"{PAGES}/{page}?preflight=1")
        check(
            f"Pages 备份 {page} 版本={v}",
            p_status == 200 and v in p_body,
            f"HTTP {p_status}, has_ver={v in p_body}",
        )


def check_menu_button():
    sys.path.insert(0, str(HOME / "workspace/custom-connectors/custom.telegram-bot/bin"))
    try:
        from telegram_bot import call
    except Exception as e:
        check("Bot 凭据 getMe", False, f"导入 telegram_bot 失败: {e}")
        check("菜单按钮 URL", False,
              "凭据只放行 getMe，菜单需 AB 更新 secret 后调 mod_bot_setup 设置")
        return

    try:
        me = call("getMe")
        username = (
            ((me.get("result") or {}).get("username") or "")
            if isinstance(me, dict)
            else ""
        )
        check("Bot 凭据 getMe", username == BOT_USERNAME,
              username if username == BOT_USERNAME
              else f"期望 {BOT_USERNAME}，实际 {username or str(me)[:120]}")
    except Exception as e:
        check("Bot 凭据 getMe", False, f"getMe 异常: {e}")

    # 凭据 placement 只放行 getMe，getChatMenuButton 直连必 404；
    # 改经网关 mod_bot_setup（x-mod-secret 鉴权、幂等）设置并回读 getChatMenuButton，
    # 确认 menu.url == ENTRY 且 menu.text == "YinThan"。
    try:
        secret_path = HOME / "workspace/goals/soulspace/hidden_files/.mod_secret"
        secret = secret_path.read_text(encoding="utf-8").strip()
        status, _headers, body = http(
            GATEWAY,
            data=json.dumps({"action": "mod_bot_setup", "payload": {}}).encode(),
            headers={"Content-Type": "application/json", "x-mod-secret": secret},
        )
        d = json.loads(body)
        data = d.get("data") or {}
        steps = {s.get("step"): s.get("ok") for s in data.get("steps", [])}
        menu = data.get("menu") or {}
        ok = (
            status == 200
            and d.get("ok") is True
            and data.get("username") == BOT_USERNAME
            and steps.get("setChatMenuButton") is True
            and steps.get("getChatMenuButton") is True
            and menu.get("url") == ENTRY
            and menu.get("text") == "YinThan"
        )
        check(
            "菜单按钮 URL",
            ok,
            f"YinThan→{ENTRY}" if ok
            else f"HTTP {status}, 实际 menu={menu}, 期望 url={ENTRY}",
        )
    except Exception as e:
        check("菜单按钮 URL", False, f"mod_bot_setup 验证异常: {e}")


def check_standalone_build():
    # 坑：standalone 合并版重复声明（textEncoder）导致网关 BOOT_ERROR 503，
    # 单测跑的是源文件测不出来。部署前必须对合并单文件做一次构建检查。
    standalone = HOME / "workspace/goals/soulspace/hidden_files/telegram-api-standalone.ts"
    bun = shutil.which("bun") or "/opt/hatch-image/bin/bun"
    if not standalone.exists():
        check("standalone 网关构建", False, f"找不到 {standalone}")
        return
    with tempfile.TemporaryDirectory() as td:
        r = subprocess.run([bun, "build", str(standalone), "--target=browser",
                            "--outfile", f"{td}/standalone.js"],
                           capture_output=True, text=True, timeout=60)
    check("standalone 网关构建（无重复声明）", r.returncode == 0,
          (r.stderr or r.stdout).strip().splitlines()[-1][:160] if r.returncode else "")


def main():
    check_standalone_build()
    check_diag()
    check_grants()
    check_buckets()
    check_fake_initdata()
    check_pages_version()
    check_menu_button()
    print()
    if failures:
        print(f"自检未通过（共 {total_checks} 项，失败 {len(failures)} 项）：{failures}")
        print("不要喊 AB 真机测试，先修上面 FAIL 项。")
        sys.exit(1)
    print(f"自检全绿（共 {total_checks} 项全部 PASS）。可以喊 AB 真机验收（18+ → 性别 → 录名片 → 审核 → 双账号）。")


if __name__ == "__main__":
    main()
