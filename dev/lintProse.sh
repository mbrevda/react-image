#!/bin/sh
# Runs Vale on the given files, or on every Markdown file and the comments in src/.
# Vale is optional on a local computer (CI always runs it), so a missing Vale skips the check.
if ! command -v vale >/dev/null 2>&1; then
  echo 'Prose check skipped: Vale is not installed. CONTRIBUTING.md explains how to install it.'
  exit 0
fi
pinned=$(sed -n 's/^ *VALE_VERSION: //p' .github/workflows/prose.yml)
case "$(vale --version)" in
  *" $pinned") ;;
  *) echo "Vale $pinned is pinned in .github/workflows/prose.yml, and $(vale --version) is installed. Findings can differ from CI." >&2 ;;
esac
if [ ! -d .vale/styles/Google ]; then
  vale sync || exit 1
fi
if [ "$#" -eq 0 ]; then
  set -- ./*.md docs src
fi
exec vale "$@"
