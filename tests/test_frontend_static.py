"""Static checks on the showcase's frontend: nothing loads from third parties, the fonts it uses are
self-hosted and cached for offline use, and every page carries the same world (sky and navigation)."""
import re
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"
PAGES = ["index.html", "encode.html", "compare.html", "encoders.html"]
# the SVG namespace (not a request) and the local dev server named in a comment
ALLOWED_HOSTS = {"www.w3.org", "127.0.0.1"}
FONT_BUDGET = 160_000  # bytes of self-hosted fonts, all files together


def _sources():
    for pattern in ("**/*.html", "**/*.css", "**/*.js"):
        yield from FRONTEND.glob(pattern)


def test_no_third_party_urls():
    hosts = {(path.name, host) for path in _sources()
             for host in re.findall(r"https?://([a-zA-Z0-9.-]+)", path.read_text(encoding="utf-8"))}
    assert {h for _, h in hosts} <= ALLOWED_HOSTS, sorted(hosts)


def test_fonts_exist_and_are_cached():
    css = (FRONTEND / "css" / "app.css").read_text(encoding="utf-8")
    faces = re.findall(r"@font-face\s*{[^}]*}", css)
    urls = [u for face in faces for u in re.findall(r"url\(\s*['\"]?([^'\")]+)", face)]
    assert urls, "app.css declares no self-hosted fonts"
    sw = (FRONTEND / "sw.js").read_text(encoding="utf-8")
    total = 0
    for url in urls:
        path = (FRONTEND / "css" / url).resolve()
        assert path.is_file(), url
        assert path.parent == (FRONTEND / "fonts").resolve(), url
        assert f"fonts/{path.name}" in sw, f"{path.name} is not in the service worker's offline list"
        total += path.stat().st_size
    assert total <= FONT_BUDGET, total


def test_pages_share_the_world():
    navs = []
    for page in PAGES:
        html = (FRONTEND / page).read_text(encoding="utf-8")
        assert '<canvas class="sky"' in html, page
        nav = re.search(r'<nav class="tabs"[^>]*>(.*?)</nav>', html, re.S)
        assert nav, page
        navs.append(re.findall(r'href="([^"]+)"', nav.group(1)))
    assert all(n == navs[0] for n in navs), navs
    assert navs[0] == ["./", "encode.html", "compare.html", "encoders.html"]


# drawing modules that must take every colour from theme.js (the stylesheet decides colours)
THEMED_DRAWING = ["ladder.js", "bpc-graph.js", "compare-charts.js", "compare.js"]


def test_drawing_code_uses_theme_colours():
    for name in THEMED_DRAWING:
        code = (FRONTEND / "js" / name).read_text(encoding="utf-8")
        code = re.sub(r"/\*.*?\*/|//[^\n]*", "", code, flags=re.S)  # comments may name colours
        literals = re.findall(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(", code)
        assert not literals, f"{name}: {literals}"
