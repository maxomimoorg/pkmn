#!/usr/bin/env node
/**
 * Builds the two PKMN distribution packages into public/plugins/pkmn/ (git-ignored):
 *   pkmn-plugin-<version>.zip  plugin.js (ESM, React from the host) + plugin.css (@layer pkmn, [data-pkmn]) + theme.css
 *   pkmn-assets-<v>.zip        pokemon-icons/, ball-icons/, item-icons/, pokedex-frame-*.png
 *   manifest.json              { plugin: {version,url,sha256,signature,apiVersion}, assets: {version,url,sha256}, keyId }
 *
 * Signing: Ed25519 with PKMN_SIGNING_SECRET (base64 32-byte seed, or a PKCS8 PEM).
 * Without it the public dev key is used (keyId "dev"); in CI that requires PKMN_ALLOW_DEV_KEY=1 (stub mode).
 * Env: PKMN_RELEASE_BASE_URL = absolute URL prefix for package URLs (default: relative "./").
 * Flags: --serve [port]  serve public/plugins/ with CORS after building (default 4310). --serve-only skips the build.
 */
import { createHash, createPrivateKey, createPublicKey, sign } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { zipSync } from "fflate";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/plugins/pkmn");
const TMP = join(ROOT, ".plugin-build");
export const ASSETS_VERSION = "v1";
export const API_VERSION = 1;
/** Public dev seed: NOT a secret. Packages signed with it are marked keyId "dev". */
const DEV_SEED_HEX = "706b6d6e2d6465762d6b65792d4e4f542d5345435245542d646f2d6e6f742d75";
const PKCS8_ED25519_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
const MTIME = new Date("2000-01-01T00:00:00Z");
const args = process.argv.slice(2);

export function loadSigningKey(env = process.env) {
  const secret = env.PKMN_SIGNING_SECRET?.trim();
  if (secret) {
    const key = secret.includes("BEGIN")
      ? createPrivateKey(secret)
      : createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, Buffer.from(secret, "base64")]), format: "der", type: "pkcs8" });
    return { key, keyId: "prod" };
  }
  if (env.CI && env.PKMN_ALLOW_DEV_KEY !== "1") throw new Error("PKMN_SIGNING_SECRET missing in CI (set PKMN_ALLOW_DEV_KEY=1 for a dev-signed stub build)");
  return { key: createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, Buffer.from(DEV_SEED_HEX, "hex")]), format: "der", type: "pkcs8" }), keyId: "dev" };
}
export const publicKeyBase64 = (privateKey) => createPublicKey(privateKey).export({ format: "der", type: "spki" }).subarray(-32).toString("base64");
export const signedMessage = (m) =>
  `pkmn|api${m.plugin.apiVersion}|plugin:${m.plugin.version}:${m.plugin.sha256}|assets:${m.assets.version}:${m.assets.sha256}`;
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Virtual react / react-dom modules that read the host instances from globalThis.__MNT_HOST__. */
async function hostReactShim() {
  const keys = async (mod) => Object.keys(await import(mod)).filter((k) => k !== "default" && /^[A-Za-z_$][\w$]*$/.test(k));
  const reactKeys = await keys("react");
  const domKeys = await keys("react-dom");
  const G = `(globalThis.__MNT_HOST__ || (() => { throw new Error("pkmn: globalThis.__MNT_HOST__ is not set") })())`;
  const mods = {
    react: `const R=${G}.React;export default R;export const {${reactKeys.join(",")}}=R;`,
    "react/jsx-runtime": `const R=${G}.React;export const Fragment=R.Fragment;export function jsx(t,p,k){return R.createElement(t,k===undefined?p:{...p,key:k})}export const jsxs=jsx;`,
    "react-dom": `const D=${G}.ReactDOM;export default D;export const {${domKeys.join(",")}}=D;`,
  };
  mods["react/jsx-dev-runtime"] = mods["react/jsx-runtime"].replace("export const jsxs=jsx;", "export const jsxs=jsx;export const jsxDEV=jsx;");
  return {
    name: "mnt-host-react", enforce: "pre",
    resolveId: (id) => (id in mods ? `\0mnt:${id}` : null),
    load: (id) => (id.startsWith("\0mnt:") ? mods[id.slice(5)] : null),
  };
}

/** Wraps plugin CSS in @layer pkmn and scopes every selector to [data-pkmn]. */
export async function scopeCss(css) {
  const postcss = (await import("postcss")).default;
  const root = postcss.parse(css);
  const scopeSel = (s) => {
    s = s.trim();
    if (!s || s.includes("[data-pkmn]")) return s;
    if (/^(:root|:host|html|body)$/.test(s)) return "[data-pkmn]";
    if (s === ".dark") return ".dark [data-pkmn]";
    const parts = [`:where([data-pkmn]) ${s}`];
    if (!s.includes("::") && !/^(:root|:host|html|body)\b/.test(s)) parts.push(`${s}:where([data-pkmn])`);
    return parts.join(", ");
  };
  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    rule.selectors = rule.selectors.map(scopeSel);
  });
  const layer = postcss.atRule({ name: "layer", params: "pkmn" });
  for (const node of [...root.nodes]) {
    if (node.type === "atrule" && ["import", "charset", "property", "font-face"].includes(node.name)) continue;
    layer.append(node.remove());
  }
  root.append(layer);
  return root.toString();
}

async function buildCode() {
  const { build } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  await rm(TMP, { recursive: true, force: true });
  await build({
    configFile: false, root: ROOT, logLevel: "warn", publicDir: false,
    plugins: [await hostReactShim(), react(), tailwind()],
    resolve: { alias: { "@": join(ROOT, "src") } },
    define: { "process.env.NODE_ENV": '"production"' },
    build: {
      outDir: TMP, emptyOutDir: true, minify: true, sourcemap: false,
      lib: { entry: join(ROOT, "src/plugin/bundle-entry.ts"), formats: ["es"], fileName: () => "plugin.js", cssFileName: "plugin" },
      rolldownOptions: { output: { codeSplitting: false, minify: true } },
    },
  });
  const files = await readdir(TMP);
  const cssName = files.find((f) => f.endsWith(".css"));
  if (!cssName) throw new Error("plugin css not emitted");
  return {
    "plugin.js": await readFile(join(TMP, "plugin.js")),
    "plugin.css": Buffer.from(await scopeCss(await readFile(join(TMP, cssName), "utf8"))),
    "theme.css": await readFile(join(ROOT, "src/plugin/theme.css")),
  };
}

async function collect(dir, base, out) {
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) await collect(p, base, out);
    else out[relative(base, p).split("\\").join("/")] = [await readFile(p), { level: 0, mtime: MTIME }];
  }
}
async function buildAssetsZip() {
  const pub = join(ROOT, "public");
  const files = {};
  for (const d of ["pokemon-icons", "ball-icons", "item-icons"]) await collect(join(pub, d), pub, files);
  for (const f of ["pokedex-frame-1.png", "pokedex-frame-2.png"]) files[f] = [await readFile(join(pub, f)), { level: 0, mtime: MTIME }];
  return Buffer.from(zipSync(files));
}

export async function main() {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
  const version = pkg.version;
  const { key, keyId } = loadSigningKey();
  const code = await buildCode();
  const pluginZip = Buffer.from(zipSync(Object.fromEntries(Object.entries(code).map(([n, b]) => [n, [b, { level: 9, mtime: MTIME }]]))));
  const assetsZip = await buildAssetsZip();
  const base = process.env.PKMN_RELEASE_BASE_URL ? process.env.PKMN_RELEASE_BASE_URL.replace(/\/?$/, "/") : "./";
  const pluginName = `pkmn-plugin-${version}.zip`, assetsName = `pkmn-assets-${ASSETS_VERSION}.zip`;
  const manifest = {
    name: "pkmn",
    plugin: { version, url: base + pluginName, sha256: sha256(pluginZip), signature: "", apiVersion: API_VERSION },
    assets: { version: ASSETS_VERSION, url: base + assetsName, sha256: sha256(assetsZip) },
    keyId,
  };
  manifest.plugin.signature = sign(null, Buffer.from(signedMessage(manifest), "utf8"), key).toString("base64");
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, pluginName), pluginZip);
  await writeFile(join(OUT, assetsName), assetsZip);
  await writeFile(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  await writeFile(join(OUT, "public-key.txt"), publicKeyBase64(key) + "\n");
  await rm(TMP, { recursive: true, force: true });
  const kb = (b) => `${(b.length / 1024).toFixed(0)} KB`;
  console.log(`pkmn ${version} (${keyId} key)\n  ${pluginName}  ${kb(pluginZip)}  sha256 ${manifest.plugin.sha256}\n  ${assetsName}  ${kb(assetsZip)}  sha256 ${manifest.assets.sha256}\n  -> ${relative(ROOT, OUT)}/`);
  return manifest;
}

const TYPES = { ".json": "application/json", ".zip": "application/zip", ".txt": "text/plain", ".js": "text/javascript", ".css": "text/css" };
export function serve(port = 4310) {
  const dir = join(ROOT, "public/plugins");
  createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const p = join(dir, decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
    if (!p.startsWith(dir)) return res.writeHead(403).end();
    try { const body = await readFile(p); res.writeHead(200, { "Content-Type": TYPES[extname(p)] ?? "application/octet-stream" }).end(body); }
    catch { res.writeHead(404).end("not found"); }
  }).listen(port, () => console.log(`serving public/plugins/ with CORS on http://localhost:${port}/pkmn/manifest.json`));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = args.findIndex((a) => a === "--serve" || a === "--serve-only");
  if (!args.includes("--serve-only")) await main();
  if (i >= 0) serve(Number(args[i + 1]) || 4310);
}
