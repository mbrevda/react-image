#!/bin/sh
# Installs the pinned Vale, the npm dependencies and the Vale styles for a Pullfrog run.
# The post-checkout hook in the Pullfrog console runs it on the pull request head, in the Pullfrog sandbox without the provider keys.
# The sandbox blocks sudo, but the runner user can write to /usr/local/bin.
set -eu

# Renovate updates this pin and the pins in prose.yml and dev/lintProse.sh.
# renovate: datasource=github-releases depName=vale-cli/vale
VALE_VERSION=3.30.0

case "$(uname -m)" in
  x86_64) arch=64-bit ;;
  aarch64 | arm64) arch=arm64 ;;
  *) echo "No Vale release for $(uname -m)." >&2; exit 1 ;;
esac

curl -fsSL "https://github.com/vale-cli/vale/releases/download/v${VALE_VERSION}/vale_${VALE_VERSION}_Linux_${arch}.tar.gz" |
  tar -xz -C /usr/local/bin vale

npm ci
vale sync
