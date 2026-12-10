#!/bin/sh
# Prepares a Pullfrog run: the pinned Vale, the dependencies and the Vale styles.
# The Pullfrog workflow runs it on the head of the pull request,
# so the install uses the lockfile and the Vale version of that branch.
# CI reads VALE_VERSION from this file too. Renovate updates it through the `# renovate:` comment above it.
set -eu

# renovate: datasource=github-releases depName=vale-cli/vale
VALE_VERSION=3.30.0

case "$(uname -m)" in
  x86_64) arch=64-bit ;;
  aarch64 | arm64) arch=arm64 ;;
  *) echo "No Vale release for $(uname -m)." >&2; exit 1 ;;
esac

sudo=''
if [ "$(id -u)" -ne 0 ]; then sudo=sudo; fi

curl -fsSL "https://github.com/vale-cli/vale/releases/download/v${VALE_VERSION}/vale_${VALE_VERSION}_Linux_${arch}.tar.gz" |
  $sudo tar -xz -C /usr/local/bin vale
vale --version

npm ci
vale sync
