/// Compiles and server-renders custom `.jsx`/`.tsx` Ilha pages for `blud`.
/// Invoked by `blud` as: `node runner.mjs job.json`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const jobPath = process.argv[2];
if (!jobPath) {
  process.stderr.write("blud page-runner: missing job file\n");
  process.exit(1);
}

const job = JSON.parse(readFileSync(jobPath, "utf8"));
const nodePaths = (job.nodePaths || []).filter((p) => typeof p === "string" && p.length > 0 && existsSync(p));

function loadEsbuild() {
  const req = createRequire(import.meta.url);
  for (const dir of nodePaths) {
    const candidate = join(dir, "esbuild", "lib", "main.js");
    if (existsSync(candidate)) return req(candidate);
  }
  try {
    return req("esbuild");
  } catch (err) {
    throw new Error(
      `Cannot find "esbuild" to build custom .jsx/.tsx pages. Install esbuild and ilha in your project (or set BLUD_NODE_PATH). Searched: ${nodePaths.join(", ") || "(none)"}\n${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function unescapeHtml(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function extractHeadings(html) {
  const headings = [];
  const re = /<h([23])\b[^>]*\bid=(["'])([^"']+)\2[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = re.exec(html)) !== null) {
    const level = Number(match[1]);
    const id = unescapeHtml(match[3]);
    const text = unescapeHtml(match[4].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    if (id && text) headings.push({ level, id, text });
  }
  return headings;
}

function ensureString(value) {
  return typeof value === "string" ? value : "";
}

async function run() {
  const esbuild = loadEsbuild();
  const tmpDir = resolve(job.tmpDir);
  mkdirSync(tmpDir, { recursive: true });
  const results = [];

  for (let i = 0; i < job.pages.length; i++) {
    const page = job.pages[i];
    const absFile = resolve(page.file);
    const fileDir = dirname(absFile);
    const pageNodePaths = [...nodePaths];
    let cur = fileDir;
    for (let depth = 0; depth < 6; depth++) {
      const nm = join(cur, "node_modules");
      if (existsSync(nm) && !pageNodePaths.includes(nm)) pageNodePaths.unshift(nm);
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }

    const ssrOut = join(tmpDir, `ssr-${i}.mjs`);
    const ssrSource = `
import { renderToString } from "ilha";
import * as mod from ${JSON.stringify(absFile)};
export async function renderPage(props) {
  const Page = mod.default;
  if (typeof Page !== "function") {
    throw new Error(${JSON.stringify(page.relFile)} + ": custom Ilha page must have a default export component");
  }
  const meta = (mod.meta && typeof mod.meta === "object") ? mod.meta : {};
  const hydrate = meta.hydrate !== false;
  const html = await renderToString(() => Page(props), { markers: false, snapshot: hydrate });
  return { html, meta, hydrate };
}
`;
    await esbuild.build({
      stdin: { contents: ssrSource, resolveDir: fileDir, loader: "tsx", sourcefile: "blud-ssr-entry.tsx" },
      outfile: ssrOut,
      bundle: true,
      platform: "node",
      format: "esm",
      target: "node20",
      jsx: "automatic",
      jsxImportSource: "ilha",
      nodePaths: pageNodePaths,
      loader: { ".css": "empty" },
      logLevel: "silent",
    });

    const loaded = await import(pathToFileURL(ssrOut).href);
    const { html, meta, hydrate } = await loaded.renderPage(page.props);

    const clientDir = join(tmpDir, `client-${i}`);
    mkdirSync(clientDir, { recursive: true });
    let clientJs = "";
    let css = "";

    const clientSource = hydrate
      ? `
import { mount } from "ilha";
import Page from ${JSON.stringify(absFile)};
const host = document.querySelector('[data-island="page"]');
const data = document.getElementById("blud-page-props");
const props = data ? JSON.parse(data.textContent || "{}") : {};
if (host) mount(host, () => Page(props), { hydrate: true });
`
      : `import ${JSON.stringify(absFile)};`;

    await esbuild.build({
      stdin: { contents: clientSource, resolveDir: fileDir, loader: "tsx", sourcefile: "blud-client-entry.tsx" },
      outdir: clientDir,
      entryNames: "page",
      bundle: true,
      minify: true,
      platform: "browser",
      format: "iife",
      target: "es2022",
      jsx: "automatic",
      jsxImportSource: "ilha",
      nodePaths: pageNodePaths,
      logLevel: "silent",
    });

    if (hydrate && existsSync(join(clientDir, "page.js"))) {
      clientJs = readFileSync(join(clientDir, "page.js"), "utf8");
    }
    if (existsSync(join(clientDir, "page.css"))) {
      css = readFileSync(join(clientDir, "page.css"), "utf8");
    }

    const title = ensureString(meta.title);
    const description = ensureString(meta.description);
    const label = ensureString(meta.label);
    const layout = ensureString(meta.layout) || "full";
    const image = ensureString(meta.image);
    const noindex = meta.noindex === true;
    const footer = meta.footer !== false;
    let markdown = "";
    if (typeof meta.markdown === "string") {
      markdown = meta.markdown;
    } else if (meta.markdown !== false) {
      const heading = title || page.props.title || page.slug;
      const bodyDesc = description || page.props.description || "";
      markdown = bodyDesc ? `# ${heading}\n\n${bodyDesc}\n` : `# ${heading}\n`;
    }

    results.push({
      html: ensureString(html),
      client_js: clientJs,
      css,
      title,
      description,
      label,
      layout,
      image,
      noindex,
      footer,
      hydrate,
      markdown,
      headings: extractHeadings(ensureString(html)),
    });
  }

  writeFileSync(join(tmpDir, "result.json"), JSON.stringify({ pages: results }));
}

run().catch((err) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});
