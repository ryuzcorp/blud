#!/usr/bin/env python3
"""site.py DIR: checks a site that blud made. Every tag is closed, every id is there once, and every link of the site leads somewhere."""
import html.parser, pathlib, sys, urllib.parse

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
root = pathlib.Path(sys.argv[1]).resolve()
problems = []


class Page(html.parser.HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path, self.open, self.ids, self.links = path, [], set(), []
        self.feed(path.read_text())
        if self.open:
            self.problem(f"<{self.open[-1]}> is not closed")

    def problem(self, text):
        problems.append(f"{self.path.relative_to(root)}:{self.getpos()[0]}: {text}")

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            self.open.append(tag)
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

print("\n".join(problems[:40]))
print(f"{len(pages)} pages, {links} links, {len(problems)} problems")
sys.exit(1 if problems or not pages else 0)
