/** Package verification shared by the dev-host lab, tests and (as reference) Mood n Task. */
import { verifyAsync } from "@noble/ed25519";
import { signedMessage, HOST_API_VERSION, type PkmnManifest } from "./host-api";

const toHex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
export const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

export type VerifyError = "bad-manifest" | "api-version" | "plugin-hash" | "assets-hash" | "signature";

export function isManifest(m: unknown): m is PkmnManifest {
  const x = m as PkmnManifest;
  return !!x && typeof x === "object" && typeof x.plugin?.version === "string" && /^[0-9a-f]{64}$/.test(x.plugin?.sha256 ?? "")
    && typeof x.plugin.signature === "string" && typeof x.assets?.version === "string" && /^[0-9a-f]{64}$/.test(x.assets?.sha256 ?? "");
}

/** Checks the Ed25519 signature over plugin+asset hashes, then the plugin zip hash (and the assets zip when given). */
export async function verifyPackage(args: {
  manifest: unknown; pluginZip: Uint8Array; assetsZip?: Uint8Array; publicKey: string;
}): Promise<{ ok: true } | { ok: false; error: VerifyError }> {
  const { manifest: m, pluginZip, assetsZip, publicKey } = args;
  if (!isManifest(m)) return { ok: false, error: "bad-manifest" };
  if (m.plugin.apiVersion !== HOST_API_VERSION) return { ok: false, error: "api-version" };
  let sigOk = false;
  try {
    sigOk = await verifyAsync(fromBase64(m.plugin.signature), new TextEncoder().encode(signedMessage(m)), fromBase64(publicKey));
  } catch { sigOk = false; }
  if (!sigOk) return { ok: false, error: "signature" };
  if ((await sha256Hex(pluginZip)) !== m.plugin.sha256) return { ok: false, error: "plugin-hash" };
  if (assetsZip && (await sha256Hex(assetsZip)) !== m.assets.sha256) return { ok: false, error: "assets-hash" };
  return { ok: true };
}
