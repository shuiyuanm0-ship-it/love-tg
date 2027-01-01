#!/usr/bin/env python3
"""YinThan 数据看板查询脚本（调用网关内部接口 mod_stats）。

从 ~/workspace/goals/soulspace/hidden_files/.mod_secret 读取审核密钥，
POST 到 telegram-api 网关的 mod_stats action，中文格式化打印核心指标。
支持 --json 输出原始 JSON。密钥永不打印。
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_GATEWAY = "https://qwccxhjmltkvpbhimhkr.supabase.co/functions/v1/telegram-api"
DEFAULT_SECRET_PATH = Path.home() / "workspace/goals/soulspace/hidden_files/.mod_secret"


def load_mod_secret(secret_path: Path) -> str:
    if not secret_path.exists():
        raise RuntimeError(f"未找到密钥文件: {secret_path}")
    secret = secret_path.read_text(encoding="utf-8").strip()
    if not secret:
        raise RuntimeError(f"密钥文件为空: {secret_path}")
    return secret


def fetch_stats(gateway_url: str, mod_secret: str, timeout: int = 20) -> dict:
    payload = json.dumps({"action": "mod_stats", "payload": {}}).encode("utf-8")
    req = urllib.request.Request(
        gateway_url,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-mod-secret": mod_secret,
            "User-Agent": "yinthan-stats/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace") if e.fp else ""
        raise RuntimeError(f"网关返回 HTTP {e.code}: {raw[:200]}") from None
    except urllib.error.URLError as e:
        raise RuntimeError(f"网络请求失败: {e.reason}") from None

    try:
        body = json.loads(raw)
    except json.JSONDecodeError:
        raise RuntimeError(f"网关返回非 JSON: {raw[:200]}") from None

    if not isinstance(body, dict) or body.get("ok") is not True or not isinstance(body.get("data"), dict):
        err = body.get("error") if isinstance(body, dict) else "invalid_response"
        raise RuntimeError(f"mod_stats 调用失败: {err}")

    return body["data"]


def format_stats_zh(data: dict) -> str:
    total_users = data.get("total_users", 0)
    today_new = data.get("today_new_users", 0)
    voice_rec = data.get("voice_recorded", 0)
    voice_ok = data.get("voice_approved", 0)
    today_greets = data.get("today_greets", 0)
    ex_total = data.get("exchanged_total", 0)
    ex_today = data.get("exchanged_today", 0)
    pend_v = data.get("pending_voice", 0)
    pend_a = data.get("pending_avatar", 0)
    gen_at = data.get("generated_at", "")

    lines = [
        "=== YinThan 数据看板（仰光自然日） ===",
        f"总用户：{total_users}",
        f"今日新增：{today_new}",
        f"录音：已录 {voice_rec} / 已通过 {voice_ok}",
        f"今日爱心：{today_greets}",
        f"交换成功：累计 {ex_total} / 今日 {ex_today}",
        f"待审核：语音 {pend_v} / 头像 {pend_a}",
        f"统计时间：{gen_at}",
    ]
    return "\n".join(lines)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="查询 YinThan 运营数据看板 (mod_stats)")
    parser.add_argument("--json", action="store_true", dest="as_json", help="输出原始 JSON")
    parser.add_argument(
        "--gateway",
        default=os.environ.get("YINTHAN_GATEWAY_URL", DEFAULT_GATEWAY),
        help="网关 URL（默认读取 YINTHAN_GATEWAY_URL 或线上地址）",
    )
    parser.add_argument(
        "--secret-file",
        default=str(DEFAULT_SECRET_PATH),
        help="mod_secret 文件路径",
    )
    args = parser.parse_args(argv)

    try:
        secret = load_mod_secret(Path(args.secret_file))
        data = fetch_stats(args.gateway, secret)
    except Exception as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 1

    if args.as_json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
    else:
        print(format_stats_zh(data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
