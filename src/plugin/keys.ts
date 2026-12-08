import prodKeyFile from "../../docs/PUBLIC_KEY.txt?raw";

/**
 * Public, deliberately insecure dev key (its seed is in scripts/build-plugin.mjs).
 * Packages signed with it carry keyId "dev"; production hosts must reject them.
 */
export const DEV_PUBLIC_KEY = "wDBj4oWVG6LhgKu97hPwAngNGQ/hAHQ2THRcGEfXFEc=";

const prod = prodKeyFile.trim();
/** Production Ed25519 public key (base64, 32 bytes) or null while docs/PUBLIC_KEY.txt is unset. */
export const PROD_PUBLIC_KEY: string | null = /^[A-Za-z0-9+/]{43}=$/.test(prod) ? prod : null;
