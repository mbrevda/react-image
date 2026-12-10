# Use Vite+ as the toolchain

Development, tests, lint, format, and the package build all run through Vite+ (the `vp` command), with one configuration. The repository previously used esbuild, Jest, Prettier, `tsc`, and a build script, which were outdated and configured inconsistently with each other.
