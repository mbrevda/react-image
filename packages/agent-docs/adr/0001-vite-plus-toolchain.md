# Use Vite+ as the toolchain

The repository used esbuild, Jest, Prettier, `tsc` and a build script. These tools were old, and they did not agree with each other. We use Vite+ (the `vp` command) for development, tests, lint, format and the package build. One tool with one configuration needs less work.
