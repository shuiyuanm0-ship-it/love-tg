#!/usr/bin/env python3
"""YinThan 部署前/后一键自检（2027-01-01 真机坑固化）。

每次部署网关或前端后、喊 AB 真机测试前，必须跑通本脚本（全绿才算部署完成）。
覆盖真机踩过的坑：
  1. diag 深检：env 注入 / service client 查库 / get_me 列形 / storage bucket
     （坑：Management API 建表不自动给 service_role 授权，get_me 500）
  2. 五张 soul_* 表 service_role 授权齐全（同上，数据库侧复核）
  3. 假 initData 必须 401（验签生效；注意：假数据 401 不证明真链路通，
     所以 1/2 的深检不能省——真链路靠 diag 深检 + AB 真机验收）
  4. Pages 线上前端版本号与本地 index.html 一致
     （坑：Pages max-age=600 + Telegram WebView 缓存，新版到不了手机）
  5. 机器人菜单按钮 URL 指向当前入口 start.html
     （坑：Telegram 会去掉菜单 URL 查询串，绕缓存只能换路径）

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
ENTRY = f"{PAGES}/start.html"
BOT_USERNAME = "YinThanBot"
TABLES = ["soul_profiles", "soul_signals", "soul_voice_listens",
          "soul_reports", "soul_blocks", "soul_greets"]
NEED_PRIVS = {"SELECT", "INSERT", "UPDATE", "DELETE"}
REPO = Path(__file__).resolve().parent.parent
HOME = Path.home()

failures = []


def check(name, ok, detail=""):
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
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            try:
                return e.code, e.read().decode("utf-8", "replace")
            except Exception as read_err:  # 代理分块响应偶发 IncompleteRead，用已读部分
                partial = getattr(read_err, "partial", b"") or b""
                return e.code, partial.decode("utf-8", "replace")
        except Exception as e:  # 代理偶发断连，重试
            last = e
    raise last


def check_diag():
    status, body = http(GATEWAY + "?diag=1")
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
    status, body = http(GATEWAY, data=payload, headers={
        "Content-Type": "application/json",
        "Origin": "https://shuiyuanm0-ship-it.github.io",
    })
    check("假 initData 被拒", status == 401, f"HTTP {status}")


def check_pages_version():
    local = (REPO / "index.html").read_text()
    versions = set(re.findall(r"\?v=([0-9a-zA-Z]+)", local))
    check("本地版本号统一", len(versions) == 1, str(sorted(versions)))
    if len(versions) != 1:
        return
    v = versions.pop()
    for page in ["index.html", "start.html"]:
        status, body = http(f"{PAGES}/{page}?preflight=1")
        online = set(re.findall(r"\?v=([0-9a-zA-Z]+)", body))
        check(f"Pages {page} 版本={v}", status == 200 and online == {v},
              f"HTTP {status} 线上版本 {sorted(online)}，等缓存过期或换入口路径")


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

    try:
        res = call("getChatMenuButton")
    except Exception as e:
        check("菜单按钮 URL", False,
              f"getChatMenuButton 异常（凭据只放行 getMe，菜单需 AB 更新 secret 后调 mod_bot_setup 设置）: {e}")
        return

    if not isinstance(res, dict) or not res.get("ok"):
        err_code = res.get("error_code") if isinstance(res, dict) else None
        if err_code == 404 or "404" in str(res):
            check("菜单按钮 URL", False,
                  "404（凭据只放行 getMe，菜单需 AB 更新 secret 后调 mod_bot_setup 设置）")
        else:
            check("菜单按钮 URL", False,
                  f"凭据只放行 getMe，菜单需 AB 更新 secret 后调 mod_bot_setup 设置；返回: {str(res)[:120]}")
        return

    url = ((res.get("result") or {}).get("web_app") or {}).get("url", "")
    check("菜单按钮 URL", url == ENTRY, url or str(res)[:120])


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
        print(f"自检未通过（{len(failures)} 项）：{failures}")
        print("不要喊 AB 真机测试，先修上面 FAIL 项。")
        sys.exit(1)
    print("自检全绿。可以喊 AB 真机验收（18+ → 性别 → 录名片 → 审核 → 双账号）。")


if __name__ == "__main__":
    main()
