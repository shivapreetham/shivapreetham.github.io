// Encrypts the private catalogue for the hidden /personalshiva page.
//
// Usage (the plaintext JSON must stay OUTSIDE this repo):
//   VAULT_PASSPHRASE='your passphrase' node scripts/encrypt-vault.mjs /path/to/catalog.json
//
// Writes public/data/ps-vault.json: AES-256-GCM, key from PBKDF2-SHA256 (600k iterations).
// The browser decrypts it with the same passphrase; nothing readable is committed.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const input = process.argv[2];
const passphrase = process.env.VAULT_PASSPHRASE;
if (!input || !passphrase) {
  console.error("Usage: VAULT_PASSPHRASE='...' node scripts/encrypt-vault.mjs <catalog.json>");
  process.exit(1);
}
if (passphrase.length < 12) {
  console.error("Use a passphrase of at least 12 characters.");
  process.exit(1);
}

const plain = readFileSync(input, "utf8");
JSON.parse(plain); // fail early on invalid JSON

const iterations = 600000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey(
  { name: "PBKDF2", hash: "SHA-256", salt, iterations },
  baseKey,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt"],
);
const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plain));

const b64 = (u8) => Buffer.from(u8).toString("base64");
const out = { v: 1, kdf: "PBKDF2-SHA256", iterations, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) };

mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/ps-vault.json", JSON.stringify(out));
console.log(`Encrypted ${plain.length} bytes → public/data/ps-vault.json`);
