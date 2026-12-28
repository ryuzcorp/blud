#!/usr/bin/env python3
"""site.py DIR: checks a site that blud made. Every tag is closed, every id is there once, and every link of the site leads somewhere.
If it has a URL, every page says what it is to search engines, shared links and agents, and the files for those are right."""
import collections, hashlib, html.parser, json, pathlib, re, struct, sys, urllib.parse

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
root = pathlib.Path(sys.argv[1]).resolve()
problems = []


class Page(html.parser.HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path, self.open, self.ids, self.links = path, [], set(), []
        self.about, self.data = collections.defaultdict(list), ""
        self.feed(path.read_text())
        if self.open:
            self.problem(f"<{self.open[-1]}> is not closed")

    def problem(self, text):
        problems.append(f"{self.path.relative_to(root)}:{self.getpos()[0]}: {text}")

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            self.open.append(tag)
        given = dict(attrs)
        if tag == "meta" and ("name" in given or "property" in given):
            self.about[given.get("name") or given["property"]].append(given["content"])
        if tag == "link" and given["rel"] == "canonical":
            self.about["canonical"].append(given["href"])
        self.is_data = given.get("type") == "application/ld+json"
        for name, value in attrs:
            if name.startswith("on"):
                self.problem(f"<{tag} {name}>")
            if name == "id":
                if value in self.ids:
                    self.problem(f"id {value} is there twice")
                self.ids.add(value)
            # The empty icon, which keeps browsers from asking for /favicon.ico.
            if name in ("href", "src") and not (tag == "link" and value == "data:,"):
                self.links.append(value or "")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.open.pop()

    def handle_data(self, data):
        if self.open and self.open[-1] == "title" and "svg" not in self.open:
            self.about["title"].append(data)
        elif self.open and self.open[-1] == "script" and self.is_data:
            self.data += data

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.open or self.open[-1] != tag:
            self.problem(f"</{tag}> closes <{self.open[-1] if self.open else ''}>")
        if tag in self.open:
            while self.open.pop() != tag:
                pass


pages = {path: Page(path) for path in root.rglob("*.html")}
links = 0
for path, page in pages.items():
    if path.name == "404.html":
        continue
    for link in page.links:
        parts = urllib.parse.urlsplit(link)
        if parts.scheme or parts.netloc:
            if parts.scheme not in ("https", "http", "mailto"):
                page.problem(f"link to {link}")
            continue
        links += 1
        to = path if not parts.path else (path.parent / urllib.parse.unquote(parts.path)).resolve()
        if not to.is_file():
            page.problem(f"no file for {link}")
        elif parts.fragment and to in pages and urllib.parse.unquote(parts.fragment) not in pages[to].ids:
            page.problem(f"no id for {link}")

home = pages.get(root / "index.html")
url = home.about["canonical"][0] if home and home.about["canonical"] else ""
seen = collections.defaultdict(list)
listed = set()


def file_of(address):
    """The file of the site that an address of it means."""
    path = urllib.parse.unquote(address.removeprefix(url).split("#")[0])
    return root / (path + "index.html" if path == "" or path.endswith("/") else path)


def ids_in(value, found):
    if isinstance(value, dict):
        if "@type" in value and "@id" in value:
            found[0].add(value["@id"])
        elif list(value) == ["@id"]:
            found[1].add(value["@id"])
        value = list(value.values())
    if isinstance(value, list):
        for one in value:
            ids_in(one, found)
    return found


for path, page in pages.items() if url else ():
    about = page.about
    is_redirect = "This page has moved." in path.read_text()[:2000]
    if path.name == "404.html" or is_redirect:
        if about["robots"] != ["noindex"]:
            page.problem("may be indexed")
        continue
    for name in ("title", "description", "canonical", "og:url", "og:type", "og:site_name", "og:title", "og:description", "twitter:card"):
        if len(about[name]) != 1 or not about[name][0].strip():
            page.problem(f"{name} is {about[name]}")
    if about["canonical"] and file_of(about["canonical"][0]) != path:
        page.problem(f"canonical is {about['canonical'][0]}")
    if about["robots"]:
        if page.data:
            page.problem("is hidden and has structured data")
        continue
    listed.add(about["canonical"][0])
    seen[about["title"][0]].append(path)
    for image in about["og:image"]:
        if not image.startswith(url):
            continue
        file = file_of(image)
        if not file.is_file():
            page.problem(f"no file for {image}")
        elif about["og:image:width"]:
            head = file.read_bytes()[:26]
            if head[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", head[16:24]) != (1200, 630):
                page.problem(f"{image} is no picture of 1200 by 630")
    try:
        graph = json.loads(page.data)["@graph"]
        defined, used = ids_in(graph, (set(), set()))
        # What the program is stands on the start page.
        if missing := used - defined - {url + "#software"}:
            page.problem(f"structured data names {missing}")
        if path != home.path and not any(node["@type"] == "BreadcrumbList" for node in graph):
            page.problem("has no breadcrumbs in its data")
    except (ValueError, KeyError) as error:
        page.problem(f"structured data: {error!r}")

if url:
    for title, paths in seen.items():
        if len(paths) > 1:
            problems.append(f"{len(paths)} pages have the title {title}: {paths[0].relative_to(root)}, {paths[1].relative_to(root)}")
    sitemap = set(html.unescape(one) for one in re.findall("<loc>(.*?)</loc>", (root / "sitemap.xml").read_text()))
    if sitemap != listed:
        problems.append(f"sitemap.xml differs from the pages: {list(sitemap ^ listed)[:3]}")
if (root / "llms.txt").is_file():
    index = json.loads((root / "pages.json").read_text())
    texts = [(root / "llms.txt").read_text()] + [one["markdown"] for one in index["pages"]]
    if url:
        skill = (root / "skill.md").read_bytes()
        texts.append(skill.decode())
        [entry] = json.loads((root / ".well-known/agent-skills/index.json").read_text())["skills"]
        if entry["digest"] != "sha256:" + hashlib.sha256(file_of(entry["url"]).read_bytes()).hexdigest():
            problems.append("the digest of the skill is wrong")
        texts += [one["url"] for one in json.loads((root / ".well-known/ai-catalog.json").read_text())["entries"]]
    for text in texts:
        for link in re.findall(r"\]\(([^)]*)\)", text) or ([text] if "\n" not in text else []):
            if (link.startswith(url) if url else "//" not in link) and not file_of(link).is_file():
                problems.append(f"no file for {link}, which a file for agents names")

print("\n".join(problems[:40]))
print(f"{len(pages)} pages, {links} links, {len(problems)} problems")
sys.exit(1 if problems or not pages else 0)
