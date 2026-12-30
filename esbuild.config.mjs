import esbuild from "esbuild";
import { builtinModules } from "node:module";
import process from "node:process";

const production = process.argv[2] === "production";
const nodeBuiltins = builtinModules.flatMap((name) => [name, `node:${name}`]);
const outfile = process.env.INKPRINT_OUTFILE || "main.js";

const context = await esbuild.context({
  banner: { js: "/* Inkprint | GPL-3.0 */" },
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    ...nodeBuiltins
  ],
  format: "cjs",
  target: "es2018",
  logLevel: "info",
  sourcemap: production ? false : "inline",
  treeShaking: true,
  outfile
});

if (production) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
