#!/bin/sh
# Runs Vale on the given files, or on every Markdown file and the comments in packages/*/src/.
# Vale is optional on a local computer (CI always runs it), so a missing Vale skips the check.
if ! command -v vale >/dev/null 2>&1; then
  echo 'Prose check skipped: Vale is not installed. CONTRIBUTING.md explains how to install it.'
  exit 0
fi
# Renovate updates this pin and the pins in prose.yml and dev/setupPullfrog.sh.
# renovate: datasource=github-releases depName=vale-cli/vale
VALE_VERSION=3.30.0
case "$(vale --version)" in
  *" $VALE_VERSION") ;;
  *) echo "CI uses Vale $VALE_VERSION, but this computer has $(vale --version). Findings can differ from CI." >&2 ;;
esac
if [ ! -d .vale/styles/Google ]; then
  vale sync || exit 1
fi
if [ "$#" -eq 0 ]; then
  set -- ./*.md packages
fi
exec vale "$@"
