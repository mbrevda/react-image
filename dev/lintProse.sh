#!/bin/sh
# Checks the prose with Vale. Refer to PROSE.md and .vale.ini.
# With no arguments, all Markdown files and the comments in src/ are checked.
# Vale is optional on a local computer. CI always runs it.
if ! command -v vale >/dev/null 2>&1; then
  echo 'Vale is not installed, so the prose check is skipped. Refer to CONTRIBUTING.md.'
  exit 0
fi
if [ ! -d .vale/styles/Google ]; then
  vale sync || exit 1
fi
if [ "$#" -eq 0 ]; then
  set -- ./*.md docs src
fi
exec vale "$@"
