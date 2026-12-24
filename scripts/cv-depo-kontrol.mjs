/**
 * After the package is installed: check a company's CV server end to end with a made-up file, then delete it.
 *   node scripts/cv-depo-kontrol.mjs <folder with ikmete-baglanti.json> <İk-Mete origin>
 */
import fs from "node:fs";
import path from "node:path";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";

const [dir, origin = "https://ikmete.vercel.app"] = process.argv.slice(2);
const { url, secret } = JSON.parse(fs.readFileSync(path.join(dir, "ikmete-baglanti.json"), "utf8"));
const link = (op, p, body) => {
  const e = String(Math.floor(Date.now() / 1000) + 120);
  const h = body === undefined ? "" : createHash("sha256").update(body).digest("hex");
  return `${url}?${new URLSearchParams({ i: op, p, e, ...(h && { h }), s: createHmac("sha256", secret).update(`${op}\n${p}\n${e}${h && `\n${h}`}`).digest("hex") })}`;
};
let bad = 0;
const ok = (t, c, x = "") => {
  if (!c) bad++;
  console.log(c ? "tamam " : "HATA  ", t, c ? "" : x);
};
const p = `${randomUUID()}/inbox/${randomBytes(8).toString("hex")}-${Date.now()}-d.pdf`;
// 4 MB, the largest CV the application form accepts.
const file = Buffer.concat([Buffer.from("%PDF-1.4 deneme "), randomBytes(4 * 1024 * 1024 - 100)]);

const s = await fetch(link("durum", ""), { redirect: "manual" });
const d = await s.json().catch(() => ({}));
ok("sunucu yanıt veriyor", s.status === 200, `${s.status} ${JSON.stringify(d)}`);
ok("saat farkı 20 saniyeden az", Math.abs(d.saat - Date.now() / 1000) < 20, d.saat);
ok("güncel sürüm kurulu", d.surum === 2, d.surum);
ok("klasör yazılabilir", d.yazilabilir === true);
ok("HTTPS", d.https === true || new URL(url).hostname === "127.0.0.1");
console.log("       PHP", d.php, "· boş alan", d.bos_alan_mb, "MB");
ok("imzasız istek reddediliyor", (await fetch(url)).status === 403);
const pre = await fetch(link("yukle", p), { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" } });
ok("tarayıcıdan yüklemeye izin var", pre.ok && pre.headers.get("access-control-allow-origin") === origin, pre.status);
const up = await fetch(link("yukle", p), { method: "POST", headers: { Origin: origin, "Content-Type": "application/octet-stream" }, body: file });
ok("4 MB dosya yükleniyor", up.status === 200, up.status);
const down = await fetch(link("indir", p));
ok("aynı dosya geri iniyor", down.ok && Buffer.from(await down.arrayBuffer()).equals(file), down.status);
ok("deneme dosyası silindi", (await fetch(link("sil", p), { method: "POST" })).ok && !(await (await fetch(link("var", p))).json()).var);
const owner = randomUUID(), id = randomUUID(), rec = JSON.stringify({ surum: null, veri: { id, name: "Deneme Çalışkan" } });
ok("aday kaydı yazılıyor", (await fetch(link("kaydet", `${owner}/aday/${id}`, rec), { method: "POST", body: rec })).ok);
const list = await (await fetch(link("kayitlar", `${owner}/aday`))).json().catch(() => ({}));
ok("aday kaydı geri okunuyor", list.kayitlar?.[0]?.veri?.name === "Deneme Çalışkan" && list.bozuk === 0);
ok("deneme kaydı silindi", (await fetch(link("kayitsil", `${owner}/aday/${id}`), { method: "POST" })).ok && !(await (await fetch(link("kayitlar", `${owner}/aday`))).json()).kayitlar.length);
const go = await fetch(new URL("/kariyer/?kaynak=linkedin", url), { redirect: "manual" });
ok("Kariyer bağlantısı yönlendiriyor", go.status === 302 && /\?kaynak=linkedin$/.test(go.headers.get("location") ?? ""), `${go.status} ${go.headers.get("location")}`);
ok("ayar dosyası web'den açılmıyor", !(await (await fetch(new URL("/ikmete-cv/ayar.php", url))).text()).includes("anahtari"));
console.log(bad ? `${bad} SORUN VAR` : "HEPSİ TAMAM");
process.exitCode = bad ? 1 : 0;
