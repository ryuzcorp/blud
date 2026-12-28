#!/bin/sh
# Installs blud from GitHub Releases:
#
#   curl -fsSL https://raw.githubusercontent.com/ryuzcorp/blud/main/scripts/install.sh | sh
#
#   BLUD_VERSION=0.1.0  this version
#   BLUD_INSTALL_DIR    where to: by default /usr/local/bin if it is writable, or ~/.local/bin
#
# SHA256SUMS shows that the download is whole, not who made it. For that:
#   gh attestation verify blud-VERSION-PLATFORM.tar.gz --repo ryuzcorp/blud
#
# Everything is in functions, so a script that is cut off does nothing.
set -eu

releases=https://github.com/ryuzcorp/blud/releases

die() { echo "install: $*" >&2; exit 1; }
get() { curl -fsSL --proto '=https' --proto-redir '=https' "$@"; }

newest() {
    # Redirects to the page of the release.
    page=$(get -o /dev/null -w '%{url_effective}' "$releases/latest") || die "there is no release yet"
    echo "${page##*/}"
}
main() {
    case $(uname -s)-$(uname -m) in
        Linux-x86_64) platform=linux-amd64 ;;
        Linux-aarch64 | Linux-arm64) platform=linux-arm64 ;;
        Darwin-arm64) platform=macos-arm64 ;;
        *) die "there is no blud for $(uname -s) on $(uname -m)" ;;
    esac
    for tool in curl tar; do command -v "$tool" >/dev/null || die "$tool is needed"; done
    if command -v sha256sum >/dev/null; then sum=sha256sum; elif command -v shasum >/dev/null; then sum="shasum -a 256"; else die "sha256sum is needed"; fi

    if [ -n "${BLUD_VERSION:-}" ]; then tag=$BLUD_VERSION
    else tag=$(newest); fi
    version=${tag#v}
    # It becomes part of a URL and of a file name.
    case $version in
        '' | *[!0-9A-Za-z.-]*) die "'$version' is not a version" ;;
    esac

    name=blud-$version-$platform.tar.gz
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    echo "install: downloading blud $version" >&2
    for file in "$name" SHA256SUMS; do
        if [ -n "${BLUD_FILES:-}" ]; then cp "$BLUD_FILES/$file" "$tmp/" # for tests
        else get -o "$tmp/$file" "$releases/download/v$version/$file"; fi || die "cannot get $file of $version"
    done
    # Not with `-c`: that of macOS takes a line that it cannot read for a good one.
    want=$(awk -v name="$name" '$2 == name { print $1 }' "$tmp/SHA256SUMS")
    got=$($sum "$tmp/$name" | cut -d ' ' -f 1)
    [ -n "$want" ] && [ "$got" = "$want" ] || die "the checksum of $name is wrong"
    tar -xzf "$tmp/$name" -C "$tmp" blud

    dir=${BLUD_INSTALL_DIR:-}
    if [ -z "$dir" ]; then if [ -w /usr/local/bin ]; then dir=/usr/local/bin; else dir=$HOME/.local/bin; fi; fi
    mkdir -p "$dir"
    # A running blud keeps its file: a new one takes the name.
    chmod 755 "$tmp/blud"
    cp "$tmp/blud" "$dir/.blud.new"
    mv "$dir/.blud.new" "$dir/blud"
    echo "install: $("$dir/blud" --version) is in $dir" >&2

    case ":$PATH:" in *":$dir:"*) ;; *) echo "install: add $dir to PATH" >&2 ;; esac
}

main
