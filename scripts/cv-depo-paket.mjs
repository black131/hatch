/**
 * Build the install package for a company that keeps applicant data on its own server.
 * Run again on the same folder to refresh the code; its keys are kept.
 *
 *   node scripts/cv-depo-paket.mjs <output folder> <https://site/cv-depo/> <careers page> [more allowed origins…]
 *
 * The output holds secrets: keep it out of the repository.
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const [out, url, careers, ...origins] = process.argv.slice(2);
if (!out || !url || !careers) throw new Error("Kullanım: node scripts/cv-depo-paket.mjs <klasör> <https://site/cv-depo/> <kariyer sayfası> [izinli adres…]");
const target = new URL(careers).href;
if (/['\\]/.test(target)) throw new Error("Kariyer adresi geçersiz");
const allowed = [...new Set([target, ...origins].map((o) => new URL(o).origin))];
const settings = path.join(out, "sunucuya", "ikmete-cv", "ayar.php");
const fresh = !fs.existsSync(settings);
if (fresh && fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`${out} başka dosyalar içeriyor.`);
const src = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "entegrasyon", "cv-depo");
const secret = randomBytes(36).toString("base64url");

fs.mkdirSync(path.join(out, "sunucuya", "cv-depo"), { recursive: true });
fs.mkdirSync(path.join(out, "sunucuya", "ikmete-cv", "depo"), { recursive: true });
for (const f of ["index.php", ".htaccess", ".user.ini"]) fs.copyFileSync(path.join(src, f), path.join(out, "sunucuya", "cv-depo", f));
fs.copyFileSync(path.join(src, "KURULUM.md"), path.join(out, "KURULUM.md"));
fs.mkdirSync(path.join(out, "sunucuya", "kariyer"), { recursive: true });
fs.writeFileSync(path.join(out, "sunucuya", "kariyer", "index.php"), fs.readFileSync(path.join(src, "..", "kariyer", "index.php"), "utf8").replace("__KARIYER_ADRESI__", target));
fs.writeFileSync(path.join(out, "sunucuya", "ikmete-cv", ".htaccess"), "Require all denied\n");
fs.writeFileSync(path.join(out, "sunucuya", "ikmete-cv", "depo", "BU-KLASORU-SILMEYIN.txt"), "Aday kayitlari ve CV dosyalari burada sifreli durur.\n");
if (!fresh) {
  console.log(`Kod güncellendi, anahtarlar korundu: ${out}`);
  process.exit();
}
fs.writeFileSync(
  settings,
  `<?php
// GİZLİ: bu dosyayı kimseyle paylaşmayın, web klasörüne koymayın.
return [
    'imza_anahtari' => '${secret}',
    // Kaybolursa CV'ler açılamaz. Bir kopyasını yedekten ayrı bir yerde saklayın.
    'sifreleme_anahtari' => '${randomBytes(32).toString("base64")}',
    'depo' => __DIR__ . '/depo',
    'izinli_adresler' => [${allowed.map((o) => `'${o}'`).join(", ")}],
];
`,
);
fs.writeFileSync(path.join(out, "ikmete-baglanti.json"), JSON.stringify({ url: new URL(url).href, secret }, null, 2) + "\n");
console.log(`Paket hazır: ${out}`);
