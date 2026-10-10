// Generates ADMIN_PASSWORD_HASH (scrypt) and a fresh ADMIN_SESSION_SECRET.
// Usage: npm run admin:hash-password   (the password is typed, not echoed)
import { randomBytes, scryptSync } from "node:crypto";
import { stdin, stdout } from "node:process";

const N = 2 ** 16;
const r = 8;
const p = 1;
const MIN_LENGTH = 12;

function promptHidden(question) {
  return new Promise((resolve) => {
    stdout.write(question);
    let input = "";
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    // Raw mode delivers one keypress per event; multi-char chunks are pastes.
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") process.exit(130); // Ctrl+C
        if (char === "\r" || char === "\n" || char === "\u0004") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          resolve(input);
          return;
        }
        if (char === "\u007f") input = input.slice(0, -1);
        else input += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function readPiped() {
  let data = "";
  for await (const chunk of stdin) data += chunk;
  const [first = "", second = first] = data.split(/\r?\n/);
  return [first, second];
}

const [password, confirm] = stdin.isTTY
  ? [await promptHidden("Yönetici şifresi: "), await promptHidden("Şifre (tekrar): ")]
  : await readPiped();

if (password.length < MIN_LENGTH) {
  console.error(`Şifre en az ${MIN_LENGTH} karakter olmalı.`);
  process.exit(1);
}
if (confirm !== password) {
  console.error("Şifreler eşleşmiyor.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r, p, maxmem: 256 * N * r });

console.log("\n.env dosyana ekle:\n");
console.log(`ADMIN_PASSWORD_HASH=scrypt:${N}:${r}:${p}:${salt.toString("base64url")}:${hash.toString("base64url")}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
