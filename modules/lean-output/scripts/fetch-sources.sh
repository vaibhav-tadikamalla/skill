#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p .sources && cd .sources
get() { # owner/repo commit
  local d="${1##*/}"
  [ -d "$d/.git" ] || git init -q "$d"
  git -C "$d" fetch -q --depth 1 "https://github.com/$1" "$2"
  git -C "$d" checkout -q FETCH_HEAD
  echo "ok $1"
}
get DietrichGebert/ponytail c01848810e995f356b91dfcf5d1d24fa8c5dda67
get drona23/claude-token-efficient 20a86d74418b187c2c76a1f730d63fd02af26986
get JuliusBrussee/caveman 95227c7c981aa64e97c2398cb3d704e2612fe4b7
get rtk-ai/rtk 33b7d8bbf049665a2092c3b2817087635f9ebe6f
get mksglu/context-mode 44ac988b4c5c1ace3f95e516fbde52cb859a994f
