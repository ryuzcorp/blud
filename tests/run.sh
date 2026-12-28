#!/usr/bin/env bash
# Runs bin/blud on tests/project and looks at the site. Needs Blood 0.0.25 and Python 3.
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
hasnt "--public hides what is private in an app" site/assets/search.js draw.line
has "--title names the site" site/index.html 'A &amp; B'
has "--url makes a sitemap" site/sitemap.xml https://example.com/docs/api/shapes/struct.Circle.html

refuses "a folder with other files" "did not make" "$blud" build "$work/project" -o "$work/project"
if [[ -e $work/project/shapes/src/lib.blood ]]; then ok "and leaves it alone"; else fail "and leaves it alone"; fi
mkdir "$work/empty"
refuses "a folder without a project" "blood" "$blud" build "$work/empty"
refuses "a missing compiler" "no-such-blood" "$blud" build "$work/project" --blood no-such-blood -o "$work/none"
echo 'pub fn broken( {' >>"$work/project/shapes/src/solid.blood"
refuses "a project that does not load, with the place" "solid.blood" "$blud" build "$work/project" -o "$work/site"
has "and keeps the last site" site/index.html Shapes
exit $failed
