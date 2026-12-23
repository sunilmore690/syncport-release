#!/bin/bash
# Checks a published release the way the app will, then writes the update
# feed to updates/macos.json. Does nothing for a release without macos.json.
#   feed.sh TAG        (needs gh, curl, jq and wails3)
set -euo pipefail
tag=${1:?usage: feed.sh TAG}
repo=${GITHUB_REPOSITORY:-sunilmore690/syncport-release}
cd "$(dirname "$0")/../.."
feed=updates/macos.json
key=updates/updater.pub
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

fail() { echo "error: $*" >&2; exit 1; }

[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "unexpected tag: $tag"
assets=$(gh release view "$tag" -R "$repo" --json assets -q '.assets[].name')
if ! grep -qx macos.json <<<"$assets"; then
  echo "$tag has no macos.json; the feed stays as it is"
  exit 0
fi
[[ -s $key ]] || fail "$key is missing; add the public update key"

base="https://github.com/$repo/releases/download/$tag"
curl -fsSL --retry 5 --retry-all-errors -o "$tmp/macos.json" "$base/macos.json"
version=$(jq -er .version "$tmp/macos.json")
[[ ${version#v} == "${tag#v}" ]] || fail "macos.json is for $version, not $tag"

# Never offer an older version than the one users are offered now.
if [[ -e $feed ]]; then
  now=$(jq -er .version "$feed")
  newest=$(printf '%s\n' "${now#v}" "${version#v}" | sort -V | tail -1)
  [[ $newest == "${version#v}" ]] || fail "the feed already offers $now, which is newer"
fi

# Every file the feed names must come from this release and be signed.
count=0
while IFS= read -r url; do
  name=${url##*/}
  [[ $url == "$base/$name" ]] || fail "the feed points outside this release: $url"
  curl -fsSL --retry 5 --retry-all-errors -o "$tmp/$name" "$url"
  count=$((count + 1))
done < <(jq -r '.artifacts[].url' "$tmp/macos.json")
[[ $count -gt 0 ]] || fail "macos.json names no files"
# The next check accepts a file that has only a checksum; the app does not.
jq -e 'all(.artifacts[]; (.signature // "") != "")' "$tmp/macos.json" >/dev/null || fail "macos.json is not signed"
wails3 updater verify -manifest "$tmp/macos.json" -publickey "$key"

cp "$tmp/macos.json" "$feed"
echo "$feed now offers $version"
