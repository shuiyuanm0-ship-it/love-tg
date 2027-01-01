#!/usr/bin/env python3
"""将 template.html 与本地 CSS/JS 打包为单文件 index.html 和 start.html。

保留 telegram-web-app.js 与 Google Fonts 外链不动；
内联 style1.css/style2.css 与 lang/guard/app1/app2/app3/db.js，
确保单请求即可加载完整前端（GitHub Pages / 未来 Cloudflare Pages）。
"""
import re
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
TEMPLATE = REPO / "template.html"
CSS_FILES = ["style1.css", "style2.css"]
JS_FILES = ["lang.js", "guard.js", "app1.js", "app2.js", "app3.js", "db.js"]

LINK_RE = re.compile(
    r'<link\s+rel="stylesheet"\s+href="(style[12]\.css)(?:\?[^"]*)?"\s*/?>'
)
SCRIPT_RE = re.compile(
    r'<script\s+src="((?:lang|guard|app1|app2|app3|db)\.js)(?:\?[^"]*)?"\s*></script>'
)


def bundle() -> str:
    html = TEMPLATE.read_text(encoding="utf-8")

    css_contents = {}
    for name in CSS_FILES:
        content = (REPO / name).read_text(encoding="utf-8")
        assert not re.search(r"</style", content, re.IGNORECASE), (
            f"{name} 包含非法 </style，无法安全内联"
        )
        css_contents[name] = content

    js_contents = {}
    for name in JS_FILES:
        content = (REPO / name).read_text(encoding="utf-8")
        assert not re.search(r"</script", content, re.IGNORECASE), (
            f"{name} 包含非法 </script，无法安全内联"
        )
        js_contents[name] = content

    inlined_css = []

    def replace_css(match: re.Match) -> str:
        name = match.group(1)
        inlined_css.append(name)
        return f"<style data-src=\"{name}\">\n{css_contents[name]}\n</style>"

    html = LINK_RE.sub(replace_css, html)
    assert inlined_css == CSS_FILES, f"CSS 内联顺序/数量异常: {inlined_css}"

    inlined_js = []

    def replace_js(match: re.Match) -> str:
        name = match.group(1)
        inlined_js.append(name)
        return f"<script data-src=\"{name}\">\n{js_contents[name]}\n</script>"

    html = SCRIPT_RE.sub(replace_js, html)
    assert inlined_js == JS_FILES, f"JS 内联顺序/数量异常: {inlined_js}"

    assert "https://telegram.org/js/telegram-web-app.js" in html, "缺少 telegram-web-app.js 外链"
    assert "https://fonts.googleapis.com" in html, "缺少 Google Fonts 外链"

    return html


def main() -> None:
    bundled = bundle()
    for target in ("index.html", "start.html"):
        (REPO / target).write_text(bundled, encoding="utf-8")
    size = len(bundled.encode("utf-8"))
    print(f"Bundled index.html and start.html ({size} bytes)")


if __name__ == "__main__":
    main()
