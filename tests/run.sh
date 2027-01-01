#!/usr/bin/env bash
# Runs bin/blud on tests/project and looks at the site. Needs Blood 0.0.30 and Python 3.
set -uo pipefail
cd "$(dirname "$0")/.." || exit
blud=$PWD/bin/blud
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failed=0
ok() { echo "ok    $1"; }
fail() { echo "FAIL  $1"; failed=1; }
has() { # name file text
    if grep -qF -- "$3" "$work/$2"; then ok "$1"; else fail "$1: no $3 in $2"; fi
}
hasnt() { if grep -qF -- "$3" "$work/$2"; then fail "$1: $3 in $2"; else ok "$1"; fi; }
refuses() { # name text command...
    local name=$1 text=$2 out
    shift 2
    if out=$("$@" 2>&1); then fail "$name: it did not fail"; elif grep -qF -- "$text" <<<"$out"; then ok "$name"; else fail "$name: $out"; fi
}

cp -R tests/project "$work/project"
# The project of the first runs has no blud.toml.
"$blud" build "$work/project" -o "$work/site" || fail "builds"
if python3 tests/site.py "$work/site"; then ok "links, ids and tags"; else fail "links, ids and tags"; fi

has "a struct has its declaration" site/api/shapes/struct.Circle.html 'id="field.radius"'
has "a method is on the page of its type" site/api/shapes/struct.Circle.html 'id="grow"'
has "so is a constant" site/api/shapes/struct.Circle.html 'id="MAX"'
has "an example in a comment is highlighted" site/api/shapes/struct.Circle.html 'class="n">2.0</span>'
hasnt "a private field is hidden in a library" site/api/shapes/struct.Circle.html secret
hasnt "so is a private function" site/assets/search.js shapes.hidden
has "names that differ in case have their own pages" site/api/shapes/fn.circle.html circle
has "a clause after the signature is part of it" site/api/shapes/fn.check_corners.html ensures
hasnt "the body is not" site/api/shapes/fn.check_corners.html 1e9
has "an implementor is on the page of the trait" site/api/shapes/trait.Area.html struct.Circle.html
has "an app shows what is private" site/api/draw/struct.Plan.html private
hasnt "tests are left out" site/assets/search.js lib_tests
hasnt "HTML in a comment is text" site/api/shapes/struct.Circle.html '<b>bold</b>'
hasnt "a README brings no scripts" site/index.html 'alert("README")</script>'
hasnt "nor links with code" site/guide/more/deep.html 'href="javascript:'
has "a box is one" site/guide/more/deep.html 'class="alert warning"'
has "agents get Markdown" site/api/shapes/struct.Circle.md 'pub struct Circle'
has "and a list" site/llms.txt api/shapes/struct.Circle.md

"$blud" build "$work/project" -o "$work/site" --public --title 'A & B' --url https://example.com/docs >/dev/null || fail "builds again in the same folder"
has "a page has a picture for shared links" site/api/shapes/struct.Circle.html '<meta property="og:image" content="https://example.com/docs/og/api/shapes/struct.Circle.png">'
has "and says what it is" site/api/shapes/struct.Circle.html '"@type":"APIReference"'
has "agents get a skill" site/skill.md 'name: a-b'
has "and all pages as one text" site/llms-full.txt 'Page: https://example.com/docs/api/shapes/struct.Circle.md'
if [[ -e $work/site/robots.txt ]]; then fail "robots.txt is for the root of a host"; else ok "robots.txt is for the root of a host"; fi
hasnt "--public hides what is private in an app" site/assets/search.js draw.line
has "--title names the site" site/index.html 'A &amp; B'
has "--url makes a sitemap" site/sitemap.xml https://example.com/docs/api/shapes/struct.Circle.html

cp -R "$work/project" "$work/own"
"$blud" init "$work/own" >/dev/null && "$blud" build "$work/own" >/dev/null || fail "init"
refuses "init keeps what is there" "already" "$blud" init "$work/own"
cat >"$work/own/blud.toml" <<'TOML'
title = "Mine"
description = "All of it."
out = "public"
exclude = ["shapes/src/solid.blood"]
source = false
repository = "https://github.com/you/mine"
branch = "main"
logo = { light = "docs/logo.svg", dark = "docs/night.svg", text = "" }
icon = "docs/logo.svg"
banner = "New: the [start](docs/start.md)"
links = [{ text = "Circle", href = "shapes.Circle" }, { text = "Blog", href = "https://example.com" }]
image = "docs/logo.svg"
url = "https://example.com"
organization = { text = "You, Inc.", href = "https://you.example" }
redirects = { "begin" = "docs/start.md#a-heading", "/old/circle/" = "shapes.Circle" }
css = "docs/own.css"
head = "docs/head.html"
[footer]
text = "(c) you"
links = [{ text = "License", href = "LICENSE" }]
credit = false
[agents]
notes = "Use it for areas."
training = false
[theme]
accent = { light = "teal", dark = "#6bf" }
mode = "dark"
toggle = false
radius = "none"
font = "Inter, sans-serif"
TOML
echo '<svg xmlns="http://www.w3.org/2000/svg"/>' | tee "$work/own/docs/logo.svg" >"$work/own/docs/night.svg"
echo '.mine { color: red }' >"$work/own/docs/own.css"
echo '<meta name="mine" content="1">' >"$work/own/docs/head.html"
printf '\n![A drawing](logo.svg)\n' >>"$work/own/docs/start.md"
printf -- '---\ntitle: Pictured\nimage: logo.svg\n---\nText.\n' >"$work/own/docs/pictured.md"
printf -- '---\ntitle: Secret\nnoindex: true\n---\nText.\n' >"$work/own/docs/secret.md"
"$blud" build "$work/own" >/dev/null || fail "builds with a blud.toml"
if python3 tests/site.py "$work/own/public"; then ok "a site with a blud.toml"; else fail "a site with a blud.toml"; fi
has "a logo for each theme" own/public/index.html 'class="logo on-dark" src="assets/logo-dark.svg"'
has "an image of a guide is in the site" own/public/guide/start.html 'src="../files/docs/logo.svg"'
has "the banner leads to a guide" own/public/api/shapes/index.html 'href="../../guide/start.html">start</a>'
has "a link leads to an item" own/public/index.html 'href="api/shapes/struct.Circle.html">Circle</a>'
has "a guide can be edited" own/public/guide/start.html 'https://github.com/you/mine/edit/main/docs/start.md'
has "shared links have an image" own/public/index.html '<meta property="og:image" content="https://example.com/assets/image.svg">'
has "a redirect to a guide" own/public/begin/index.html 'href="../guide/start.html#a-heading"'
has "and to an item" own/public/old/circle/index.html 'href="../../api/shapes/struct.Circle.html"'
has "one theme without a choice" own/public/index.html 'data-theme="dark" data-mode="dark" data-fixed'
has "HTML of its own" own/public/index.html '<meta name="mine" content="1">'
has "CSS of its own" own/public/assets/blud.css '.mine { color: red }'
has "colors of its own" own/public/assets/blud.css '--link: #115e59'
hasnt "no credit" own/public/index.html 'Made with'
hasnt "what is excluded is left out" own/public/assets/search.js Cube
has "a guide with an image of its own" own/public/guide/pictured.html '<meta property="og:image" content="https://example.com/files/docs/logo.svg">'
has "robots.txt says what is allowed" own/public/robots.txt 'ai-train=no'
has "a guide that nobody should find" own/public/guide/secret.html '<meta name="robots" content="noindex">'
for file in sitemap.xml llms.txt llms-full.txt pages.json skill.md; do hasnt "it is not in $file" "own/public/$file" secret; done
has "the publisher" own/public/guide/start.html '"name":"You, Inc."'
has "notes for agents" own/public/llms.txt 'Use it for areas.'
if [[ -e $work/own/public/src ]]; then fail "src is off"; else ok "src is off"; fi
"$blud" build "$work/own" -o "$work/named" --title Other >/dev/null && has "an option goes before the file" named/index.html '<title>Other: All of it</title>'
echo 'titel = "x"' >"$work/own/blud.toml"
refuses "a wrong name" "there is no option titel" "$blud" build "$work/own"
echo 'title = ' >"$work/own/blud.toml"
refuses "no TOML" "blud.toml:1:" "$blud" build "$work/own"
echo 'links = [{ text = "x", href = "docs/nope.md" }]' >"$work/own/blud.toml"
refuses "a link to nowhere" "leads nowhere" "$blud" build "$work/own"

printf 'url = "https://example.com"\nagents = false\ncards = false\n' >"$work/own/blud.toml"
"$blud" build "$work/own" >/dev/null || fail "builds without files for agents"
for file in llms.txt index.md skill.md pages.json .well-known og; do if [[ -e $work/own/site/$file ]]; then fail "$file is off"; else ok "$file is off"; fi; done
if python3 tests/site.py "$work/own/site"; then ok "a site without them"; else fail "a site without them"; fi

# Custom pages (.md and .tsx with Ilha) and static public files.
mkdir -p "$work/own/pages/_components" "$work/own/static/media"
echo "hello static" >"$work/own/static/media/note.txt"
cat >"$work/own/pages/_components/Badge.tsx" <<'TSX'
export const Badge = ({ label }: { label: string }) => <span class="badge">{label}</span>;
TSX
cat >"$work/own/pages/index.tsx" <<'TSX'
import { atom } from "ilha";
import { Badge } from "./_components/Badge.tsx";

export const meta = {
  title: "Custom Ilha Home",
  description: "Built with Ilha inside blud.",
  layout: "full",
  markdown: "# Custom Ilha Home\n\nBuilt with Ilha inside blud.\n",
};

export default function Home(props: { title: string; guides: { title: string; href: string }[] }) {
  const count = atom(0);
  return (
    <section class="hero">
      <Badge label="ILHA" />
      <h1>{props.title} Custom</h1>
      <button type="button" onclick={() => count.update((n) => n + 1)}>
        Clicks: {count}
      </button>
      {props.guides[0] ? <a href={props.guides[0].href}>{props.guides[0].title}</a> : null}
    </section>
  );
}
TSX
cat >"$work/own/pages/about.md" <<'MD'
---
title: About Custom
description: A custom Markdown page.
layout: docs
---

Hello from a custom Markdown page with a link to `shapes.Circle`.
MD
cat >"$work/own/blud.toml" <<'TOML'
title = "Shapes"
url = "https://example.com"
home = "pages/index.tsx"
pages = "pages"
public = "static"
links = [{ text = "About", href = "pages/about.md" }]
TOML
"$blud" build "$work/own" -o "$work/custom-site" >/dev/null || fail "builds custom md and ilha pages"
if python3 tests/site.py "$work/custom-site"; then ok "custom pages site valid"; else fail "custom pages site valid"; fi
has "custom Ilha home renders SSR" custom-site/index.html 'Shapes Custom</h1>'
has "custom Ilha home uses full layout" custom-site/index.html '<body class="full">'
has "custom Ilha home emits hydration bundle" custom-site/index.html 'assets/pages/index.js'
has "custom Ilha home writes client js" custom-site/assets/pages/index.js 'blud-page-props'
has "custom Ilha home emits markdown" custom-site/index.md 'Built with Ilha inside blud.'
has "custom md page renders" custom-site/about.html 'About Custom</h1>'
has "custom md page resolves item links" custom-site/about.html 'api/shapes/struct.Circle.html'
has "public static file copied" custom-site/media/note.txt 'hello static'
if [[ -e $work/custom-site/_components ]]; then fail "underscore helper ignored"; else ok "underscore helper ignored"; fi

printf 'url = "https://example.com"\ntheme.accent = "var(--x)"\n' >"$work/own/blud.toml"
refuses "a color that no picture can have" "cards = false" "$blud" build "$work/own"
echo 'redirects = { "guide/start" = "README.md" }' >"$work/own/blud.toml"
refuses "a redirect in place of a page" "cannot be a redirect" "$blud" build "$work/own"

refuses "a folder with other files" "did not make" "$blud" build "$work/project" -o "$work/project"
if [[ -e $work/project/shapes/src/lib.blood ]]; then ok "and leaves it alone"; else fail "and leaves it alone"; fi
mkdir "$work/empty"
refuses "a folder without a project" "blood" "$blud" build "$work/empty"
refuses "a missing compiler" "no-such-blood" "$blud" build "$work/project" --blood no-such-blood -o "$work/none"
echo 'pub fn broken( {' >>"$work/project/shapes/src/solid.blood"
refuses "a project that does not load, with the place" "solid.blood" "$blud" build "$work/project" -o "$work/site"
has "and keeps the last site" site/index.html Shapes
exit $failed
