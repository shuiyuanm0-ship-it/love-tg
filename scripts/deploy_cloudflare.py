#!/usr/bin/env python3
"""YinThan 前端部署到 Cloudflare Pages（预置脚本，默认 dry-run）。

前置：custom.cloudflare 连接器（Bearer，权限 Account>Cloudflare Pages>Edit）。
  token 经 surrogate 注入 wrangler 环境，不落盘不打印；Account ID 非密钥。
用法：
  python3 scripts/deploy_cloudflare.py            # dry-run：打包并打印将执行的命令
  python3 scripts/deploy_cloudflare.py --deploy   # 真部署（wrangler pages deploy）
项目名 yinthan -> https://yinthan.pages.dev（被占则改 PROJECT 常量为 yinthan-mm 重跑）
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DIST = REPO / "dist"
PROJECT = os.environ.get("CF_PAGES_PROJECT", "yinthan")
ACCOUNT_ID = "6345075378bb188a06dba0e2789f66a5"  # 非密钥


def main():
    deploy = "--deploy" in sys.argv
    # 1. 打包单文件前端（index.html / start.html）
    subprocess.run([sys.executable, str(REPO / "scripts/bundle_frontend.py")],
                   check=True, cwd=REPO)
    DIST.mkdir(exist_ok=True)
    for name in ("index.html", "start.html"):
        shutil.copy(REPO / name, DIST / name)
    print(f"dist 就绪：{sorted(p.name for p in DIST.iterdir())}")

    cmd = ["npx", "--yes", "wrangler", "pages", "deploy", str(DIST),
           f"--project-name={PROJECT}", "--branch=main"]
    if not deploy:
        print("dry-run，将执行：", " ".join(cmd))
        print(f"目标域名：https://{PROJECT}.pages.dev/start")
        print("真部署加 --deploy（token 经 custom.cloudflare surrogate 注入）")
        return
    sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
    from dynamic_credentials import dynamic_credential_entry
    env = dict(os.environ)
    env["CLOUDFLARE_API_TOKEN"] = dynamic_credential_entry("custom.cloudflare")["surrogate"]
    env["CLOUDFLARE_ACCOUNT_ID"] = ACCOUNT_ID
    subprocess.run(cmd + ["--commit-dirty=true"], check=True, cwd=REPO, env=env)
    print(f"部署完成：https://{PROJECT}.pages.dev/start")
    print("下一步：MINI_APP_URL 切新域名 + CORS 加 origin -> 部署网关 -> preflight 全绿")


if __name__ == "__main__":
    main()
