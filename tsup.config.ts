import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["scripts/*.ts"],
  format: ["esm"],
  dts: false,
  sourcemap: true,
  clean: true,
  target: "node20",
  outDir: "dist/scripts",
  splitting: false,
  banner: {
    js: "#!/usr/bin/env node",
  },
});
