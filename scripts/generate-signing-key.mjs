#!/usr/bin/env node
// Creates the production Ed25519 key pair. Run once on your machine:
//   node scripts/generate-signing-key.mjs
// - writes the PUBLIC key to docs/PUBLIC_KEY.txt (commit it);
// - writes the PRIVATE seed to ./pkmn-signing-secret.txt (git-ignored): paste it into
//   GitHub → Settings → Secrets and variables → Actions → PKMN_SIGNING_SECRET, then delete the file.
import { generateKeyPairSync } from "node:crypto";
import { writeFileSync } from "node:fs";
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const seed = privateKey.export({ format: "der", type: "pkcs8" }).subarray(-32).toString("base64");
const pub = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("base64");
writeFileSync("docs/PUBLIC_KEY.txt", pub + "\n");
writeFileSync("pkmn-signing-secret.txt", seed + "\n", { mode: 0o600 });
console.log("Public key written to docs/PUBLIC_KEY.txt:", pub);
console.log("Private seed written to pkmn-signing-secret.txt (never commit it).");
