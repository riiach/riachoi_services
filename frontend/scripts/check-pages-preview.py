"""Validate exported assets and the actual public Pages deployment."""
import concurrent.futures
import hashlib
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser

BASE = "/riachoi_services/"
MARKER = "pages-commit"


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()
        self.stylesheets = []
        self.commit = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("name") == MARKER:
            self.commit = attrs.get("content")
        url = attrs.get("href") if tag == "link" else attrs.get("src") if tag == "script" else None
        if not url:
            return
        path = urllib.parse.urlsplit(url).path
        if "_next/static/" not in path:
            return
        if not path.startswith(BASE + "_next/static/"):
            raise ValueError(f"Incorrect Pages asset base path: {path}")
        self.paths.add(urllib.parse.unquote(path[len(BASE):]))
        if tag == "link" and "stylesheet" in attrs.get("rel", "").split() and path.endswith(".css"):
            self.stylesheets.append((self.get_starttag_text(), path))


def parse(html):
    parser = Assets()
    parser.feed(html)
    return parser


def digest(data):
    return hashlib.sha256(data).hexdigest()


def prepare(root, commit):
    root = pathlib.Path(root)
    pages = [root / "index.html", root / "about/index.html", root / "blog/index.html", root / "work/index.html"]
    articles = sorted((root / "blog").glob("*/index.html"))
    if not articles:
        raise ValueError("No exported blog articles")
    works = sorted((root / "work").glob("*/index.html"))
    articles += works
    assets = {}
    for index in pages + articles:
        prepare_html(root, index, commit, assets)
    # Include chunks loaded through dynamic imports.
    for file in (root / "_next/static").rglob("*"):
        if file.is_file() and file.suffix in (".js", ".css"):
            assets[file.relative_to(root).as_posix()] = digest(file.read_bytes())
    routes = ["" if index.parent == root else index.parent.relative_to(root).as_posix() for index in pages + articles]
    (root / "build-info.json").write_text(json.dumps({"commit": commit, "assets": assets, "routes": routes}, indent=2), encoding="utf-8")
    print(f"Validated {len(assets)} assets and {len(routes)} HTML routes for {commit}")


def prepare_html(root, index, commit, assets):
    html = index.read_text(encoding="utf-8")
    page = parse(html)
    if not any(p.endswith(".css") for p in page.paths) or not any(p.endswith(".js") for p in page.paths):
        raise ValueError("Export is missing CSS or JS entry references")
    for path in sorted(page.paths):
        file = root / path
        if not file.is_file() or not file.stat().st_size:
            raise ValueError(f"Missing or empty exported asset: {path}")
        assets[path] = digest(file.read_bytes())
    # Preserve the exact generated stylesheet order and the original Next
    # stylesheet links. Inline a copy before each link, so a failed or stale
    # external CSS request cannot expose bare HTML (including the header).
    if not page.stylesheets:
        raise ValueError("No stylesheet links found in initial HTML")
    for raw, path in page.stylesheets:
        css = (root / urllib.parse.unquote(path[len(BASE):])).read_text(encoding="utf-8")

        def absolute_url(match):
            value = match.group(2).strip()
            if not value or value.startswith(("/", "#", "data:", "blob:")) or urllib.parse.urlsplit(value).scheme:
                return match.group(0)
            return 'url("' + urllib.parse.urljoin(path, value) + '")'

        css = re.sub(r"url\(\s*(['\"]?)(.*?)\1\s*\)", absolute_url, css, flags=re.I)
        css = re.sub(r"</style", r"<\\/style", css, flags=re.I)
        html = html.replace(raw, '<style data-pages-inline-css="true">' + css + '</style>' + raw, 1)
    html, count = re.subn(r"</head>", f'<meta name="{MARKER}" content="{commit}"/></head>', html, count=1, flags=re.I)
    if count != 1:
        raise ValueError("No HTML head found")
    index.write_text(html, encoding="utf-8")
    print(f"Prepared {index.relative_to(root)}; embedded {len(page.stylesheets)} initial stylesheets")


def get(url, fresh=False):
    headers = {"User-Agent": "Pages-deployment-check/1.0", "Accept-Encoding": "identity"}
    if fresh:
        headers["Cache-Control"] = "no-cache"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        return response.read(), response.headers.get_content_type()


def verify(base, commit):
    base = base.rstrip("/") + "/"
    def check_page():
        html, _ = get(base)
        page = parse(html.decode("utf-8"))
        if page.commit != commit:
            raise ValueError(f"Public canonical URL is serving {page.commit or 'an older unversioned HTML page'}, expected {commit}")
        manifest, _ = get(base + "build-info.json?commit=" + commit, fresh=True)
        info = json.loads(manifest)
        if info.get("commit") != commit:
            raise ValueError("Public build-info commit does not match")
        if not page.paths.issubset(info["assets"]):
            raise ValueError("HTML references assets outside this build")
        routes = info.get("routes", [])
        if "work" not in routes or "about" not in routes or "blog" not in routes or not any(route.startswith("blog/") for route in routes):
            raise ValueError("Work, About or blog routes missing from deployment manifest")
        for route in ["about", "blog", "work", next(route for route in routes if route.startswith("blog/"))] + [route for route in routes if route.startswith("work/")]:
            content, mime = get(base + urllib.parse.quote(route, safe="/") + "/")
            parsed = parse(content.decode("utf-8"))
            if mime != "text/html" or parsed.commit != commit or not parsed.paths.issubset(info["assets"]):
                raise ValueError(f"Incorrect public route: {route}")
            print(f"Verified public /{route}/")
        def check(item):
            path, expected = item
            data, mime = get(base + urllib.parse.quote(path, safe="/~"))
            if digest(data) != expected:
                raise ValueError(f"Asset mismatch: {path}")
            if path.endswith(".css") and mime != "text/css":
                raise ValueError(f"Wrong CSS content type: {path} ({mime})")
            if path.endswith(".js") and mime not in ("application/javascript", "text/javascript", "application/x-javascript"):
                raise ValueError(f"Wrong JS content type: {path} ({mime})")
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(check, info["assets"].items()))
        print(f"Public canonical URL and {len(info['assets'])} current assets verified for {commit}")
    for attempt in range(10):
        try:
            check_page()
            return
        except Exception as exc:
            print(f"Public verification attempt {attempt+1}: {exc}", flush=True)
            if attempt == 9:
                raise
            time.sleep(15)


if __name__ == "__main__":
    mode, target, commit = sys.argv[1:]
    if mode == "prepare":
        prepare(target, commit)
    elif mode == "verify":
        verify(target, commit)
    else:
        raise SystemExit("Expected prepare or verify")
