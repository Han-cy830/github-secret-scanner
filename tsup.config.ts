import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/action.ts"],
  format: ["esm"],
  target: "node20",
  splitting: false,
  sourcemap: true,
  clean: true,
  dts: true,
});
