/// Makes what the binary embeds: the HTML of the islands, the script that hydrates them, and the CSS. scripts/js.sh runs it with Nub on
/// Bless, in js/.
import { build } from "esbuild";
import { renderToString } from "ilha";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { theme } from "coatx/themes.stylex";
import { colors, fonts, radii } from "coatx/tokens.stylex";
import { coats } from "./src/coats.js";
import { Menu } from "./src/menu.js";
import { Search } from "./src/search.js";
import { Theme } from "./src/theme.js";

const read = (path: string): string => readFileSync(path, "utf8");

/// Leaves a file with the same contents alone, so that the compiler's cache stays good.
function write(path: string, text: string): void {
  if (!existsSync(path) || read(path) !== text) writeFileSync(path, text);
}

/// The statements of a style sheet or of a block, each with its own block.
function statements(css: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === "{") depth++;
    else if (char === "}") depth--;
    if (depth === 0 && (char === "}" || char === ";")) {
      out.push(css.slice(start, i + 1).trim());
      start = i + 1;
    }
  }
  return out;
}

/// The rules of coatx for the recipes in `coats`, each under the selector that has the recipe, and the variables of the themes.
function dress(css: string, coats: Record<string, string>): string {
  const wearers = new Map<string, string[]>();
  for (const [wearer, classes] of Object.entries(coats)) {
    for (const name of new Set(classes.split(" "))) wearers.set(name, [...(wearers.get(name) ?? []), wearer]);
  }
  const themes = new Set(["light", "dark"].flatMap((mode) => theme(mode as "light" | "dark").split(" ")));
  const keep = (statement: string): string => {
    const brace = statement.indexOf("{");
    const head = statement.slice(0, brace);
    if (brace < 0 || head.startsWith("@keyframes")) return statement;
    if (head.startsWith("@")) {
      const inside = statements(statement.slice(brace + 1, -1)).map(keep).join("");
      return inside === "" ? "" : `${head}{${inside}}`;
    }
    if (head.includes(":root") || (head.match(/\.[\w-]+/g) ?? []).some((name) => themes.has(name.slice(1)))) return statement;
    const [, names = "", rest = ""] = /^((?:\.[\w-]+)+)(.*)$/s.exec(head) ?? [];
    const [name = "", ...again] = names.split(".").slice(1);
    // coatx repeats a class to win over the same property without a condition.
    const selectors = (wearers.get(name) ?? []).map((wearer) => {
      const [, element = "", pseudo = ""] = /^(.*?)(::[\w-]+)?$/s.exec(wearer) ?? [];
      return `${element}${again.map(() => `:is(${element})`).join("")}${rest}${pseudo}`;
    });
    return selectors.length === 0 ? "" : selectors.join(",") + statement.slice(brace);
  };
  const kept = statements(css).map(keep);
  const all = kept.join("");
  const isUsed = (statement: string): boolean => {
    const name = /^@keyframes ([\w-]+)/.exec(statement)?.[1];
    return name === undefined || all.split(name).length > 2;
  };
  return kept.filter(isUsed).join("\n");
}

const kebab = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const selector = (classes: string): string => classes.split(" ").map((name) => `.${name}`).join("");

/// Runs before the first paint, so that a dark page does not flash. src/theme.tsx does the same later on.
const boot = `(()=>{let m;try{m=localStorage.getItem("blud-theme")}catch{}
if(m==="dark"||m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches){const h=document.documentElement;h.className=${JSON.stringify(theme("dark"))};h.style.colorScheme="dark"}})()`;

/// The licenses of the packages that these files are from.
function licenses(files: string[]): string {
  const names = new Set(["coatx", "@ui-sdk/core"]);
  for (const file of files) {
    const name = /.*node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1];
    if (name !== undefined) names.add(name);
  }
  const parts = [...names].sort().map((name) => {
    const folder = `node_modules/${name}`;
    const { version, license } = JSON.parse(read(`${folder}/package.json`)) as { version: string; license: string };
    const file = readdirSync(folder).find((entry) => /^licen[sc]e/i.test(entry));
    return `${name} ${version} (${license})\n\n${file === undefined ? "" : `${read(`${folder}/${file}`).trim()}\n`}`;
  });
  return parts.join("\n");
}

mkdirSync("dist", { recursive: true });
const { metafile } = await build({
  entryPoints: ["src/main.ts"],
  outfile: "dist/blud.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  jsx: "automatic",
  jsxImportSource: "ilha",
  metafile: true,
  logLevel: "warning",
});
const script = read("dist/blud.js");

const names = [colors, fonts, radii].flatMap((group) => Object.entries(group)).filter(([, value]) => value.startsWith("var("));
const css = [
  read("node_modules/@ui-sdk/core/dist/layer.css"),
  "@layer base;",
  dress(read("node_modules/coatx/dist/styles.css"), coats),
  // On the element that has the theme, because that is where the values are.
  `:root{${names.map(([name, value]) => `--${kebab(name)}:${value};`).join("")}}`,
  read("src/site.css").replaceAll("%THEME_DARK%", selector(theme("dark"))),
].join("\n");
write("dist/blud.css", css);

const constants: Record<string, string> = {
  THEME_CSS: css,
  THEME_JS: script,
  THEME_LIGHT: theme("light"),
  THEME_DARK: theme("dark"),
  THEME_BOOT: boot,
  ISLAND_MENU: await renderToString(Menu, { markers: false }),
  ISLAND_SEARCH: await renderToString(Search, { markers: false }),
  ISLAND_THEME: await renderToString(Theme, { markers: false }),
};
const lines = Object.entries(constants).map(([name, value]) => {
  let hashes = "#";
  while (value.includes(`"${hashes}`)) hashes += "#";
  return `priv const ${name}: str = r${hashes}"${value}"${hashes}\n`;
});
write("../pkg/blud/src/theme.blood", `/// Written by scripts/js.sh. Do not edit.\nnamespace blud\n\n${lines.join("")}`);
write("THIRD-PARTY.txt", licenses(Object.keys(metafile.inputs)));
