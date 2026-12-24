/**
 * Try the Aktif Ankara setup on this computer: the site and "their" CV server both run here.
 *   node --env-file=.env.local scripts/yerel-demo.mjs <demo folder> [--sessiz]
 *
 * Sign-in and the applicants' names still use the Supabase project in .env.local, through one temporary
 * account that is deleted on exit (or by the next start, if the window was simply closed). No e-mail, no AI.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const dir = path.resolve(process.argv[2] ?? "");
const quiet = process.argv.includes("--sessiz");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = 3210, CV = 8210, MAIL = /^yerel-deneme-[0-9a-f]{12}@example\.com$/;
const store = path.join(dir, "sunucu", "ikmete-cv", "depo"), stateFile = path.join(dir, "deneme-hesabi.json"), startPage = path.join(dir, "baslangic.html");
const next = path.join(root, "node_modules", "next", "dist", "bin", "next");
const { url, secret } = JSON.parse(fs.readFileSync(path.join(dir, "ikmete-baglanti.json"), "utf8"));
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const repo = path.join(root, "entegrasyon"), web = path.join(dir, "sunucu", "public_html");
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];

async function cleanUp() {
  if (!fs.existsSync(stateFile)) return;
  const { id } = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  const { data, error } = await db.auth.admin.getUserById(id);
  if (error && error.status !== 404) throw new Error(`Deneme hesabı silinemedi: ${error.message}`);
  // Only ever delete the account this script made.
  if (data?.user) {
    if (!MAIL.test(data.user.email ?? "")) throw new Error("deneme-hesabi.json başka bir hesabı gösteriyor, silinmedi.");
    must(await db.auth.admin.deleteUser(id));
  }
  if (/^[0-9a-f-]{36}$/.test(id)) fs.rmSync(path.join(store, id), { recursive: true, force: true });
  fs.rmSync(stateFile, { force: true });
  fs.rmSync(startPage, { force: true });
}

const portFree = (port) => new Promise((r) => { const s = net.createServer().once("error", () => r(false)).once("listening", () => s.close(() => r(true))).listen(port, "127.0.0.1"); });

async function createAccount() {
  const tag = randomBytes(6).toString("hex"), email = `yerel-deneme-${tag}@example.com`, password = `Deneme-${randomBytes(5).toString("hex")}!`;
  const { user } = must(await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Deneme Kullanıcısı" } }));
  // The address can't be guessed: the published site would open it too while the trial runs.
  const s = { id: user.id, slug: `deneme-${tag}`, email, password };
  fs.writeFileSync(stateFile, JSON.stringify(s));
  must(await db.from("workspace_seeds").insert({ user_id: s.id, seeded_at: "2020-01-01T00:00:00Z" }));
  must(await db.from("company_profiles").insert({ owner_id: s.id, slug: s.slug, name: "Aktif Ankara OSGB", about: "Deneme sayfasıdır, gerçek ilan içermez." }));
  const place = { tr: "Ankara", en: "Ankara" }, dept = { tr: "İş Sağlığı ve Güvenliği", en: "Occupational Health and Safety" };
  must(await db.from("jobs").insert([
    ["A Sınıfı İş Güvenliği Uzmanı", "Zorunlu: A sınıfı iş güvenliği uzmanlığı belgesi\nB sınıfı ehliyet"],
    ["C Sınıfı İş Güvenliği Uzmanı", "Zorunlu: C sınıfı iş güvenliği uzmanlığı belgesi\nB sınıfı ehliyet"],
    ["İşyeri Hekimi", "Zorunlu: İşyeri hekimliği belgesi"],
  ].map(([title, requirements]) => ({ owner_id: s.id, title, dept, location: place, status: "open", requirements, description: "Örnek ilandır." }))));
  return s;
}

/** The same files Webnof gets, always the current ones. */
function installServerFiles(s) {
  fs.mkdirSync(path.join(web, "kariyer"), { recursive: true });
  fs.copyFileSync(path.join(repo, "cv-depo", "index.php"), path.join(web, "cv-depo", "index.php"));
  fs.writeFileSync(path.join(web, "kariyer", "index.php"), fs.readFileSync(path.join(repo, "kariyer", "index.php"), "utf8").replace("__KARIYER_ADRESI__", `http://localhost:${SITE}/c/${s.slug}`));
}

function writeStartPage(s) {
  const site = `http://localhost:${SITE}`, company = `http://127.0.0.1:${CV}`;
  fs.writeFileSync(startPage, `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Aktif Ankara denemesi</title>
<style>body{font:17px/1.6 system-ui;max-width:640px;margin:48px auto;padding:0 20px;color:#1c2333}a.b{display:block;background:#00288f;color:#fff;padding:14px 18px;border-radius:12px;text-decoration:none;margin:10px 0}code{background:#eef1f7;padding:3px 8px;border-radius:6px;user-select:all}p.n{border-left:4px solid #f48100;padding-left:14px}</style>
<h1>Aktif Ankara denemesi</h1><p class="n">Yalnızca uydurma CV kullanın. Aday kayıtları ve CV'ler bu bilgisayarda durur, Enter'a basınca silinir.</p>
<h2>1. Aday olarak başvurun</h2><a class="b" href="${company}/kariyer/" target="_blank">Kariyer sayfasını aç</a><p>Örnek CV'ler <b>ornek-cvler</b> klasöründe.</p>
<h2>2. Başvuruyu panelde görün</h2><a class="b" href="${site}/login" target="_blank">Paneli aç</a><p>E-posta: <code>${s.email}</code><br>Şifre: <code>${s.password}</code></p>
<h2>3. Kayıtların nerede durduğuna bakın</h2><p>Bu bilgisayarda, şifreli olarak:<br><code>${path.join(store, s.id)}</code></p>
<p>Bitince siyah pencerede <b>Enter</b>'a basın.</p></html>`);
}

let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill();
  await sleep(500);
  try { await cleanUp(); console.log("Kapandı. Deneme hesabı, adaylar ve CV'ler silindi."); } catch (e) { console.error(e.message); code = 1; }
  process.exit(code);
}

// Leave before any clean-up: the account on file belongs to the window that is still open.
if (!(await portFree(SITE)) || !(await portFree(CV))) {
  console.error("Deneme zaten açık görünüyor. Önce öbür siyah pencereyi kapatın.");
  process.exit(1);
}

try {
  await cleanUp();
  const account = await createAccount();
  installServerFiles(account);
  const env = {
    ...process.env, NEXT_PUBLIC_APP_URL: `http://localhost:${SITE}`, SMTP_HOST: "", SMTP_USER: "", SMTP_PASS: "", GEMINI_API_KEY: "", PUBLIC_AI_SCREENING: "", CRON_SECRET: "",
    CV_STORES: JSON.stringify([{ owner: account.id, url, secret, label: "Aktif Ankara OSGB'nin kendi sunucusunda (deneme: bu bilgisayar)", osgb: true, brand: { logo: "/brands/aktif-ankara-osgb.png", color: "#00288f", accent: "#f48100" } }]),
  };
  const marker = path.join(root, ".next", "yerel-demo"), buildId = path.join(root, ".next", "BUILD_ID"), read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
  if (!read(buildId) || read(marker) !== read(buildId)) {
    console.log("İlk açılış hazırlanıyor, yaklaşık bir dakika sürer…");
    const b = spawnSync(process.execPath, [next, "build"], { cwd: root, env, encoding: "utf8" });
    if (b.status !== 0) throw new Error(`Hazırlanamadı:\n${(b.stdout + b.stderr).slice(-1500)}`);
    fs.writeFileSync(marker, read(buildId));
  }
  const php = path.join(dir, "php"), log = fs.openSync(path.join(dir, "kayit.txt"), "w"), stdio = ["ignore", log, log];
  children.push(
    spawn(path.join(php, "php.exe"), ["-n", "-d", `extension_dir=${path.join(php, "ext")}`, "-d", "extension=openssl", "-d", "extension=mbstring", "-d", "post_max_size=12M", "-S", `127.0.0.1:${CV}`, "-t", path.join(dir, "sunucu", "public_html")], { stdio }),
    spawn(process.execPath, [next, "start", "-H", "localhost", "-p", String(SITE)], { cwd: root, env, stdio }),
  );
  for (const c of children) c.on("exit", () => { if (!stopping) { console.error("Bir parça beklenmedik şekilde kapandı, ayrıntı kayit.txt dosyasında."); void stop(1); } });
  let up = false;
  for (let i = 0; i < 80 && !up; i++) { await sleep(300); up = await Promise.all([fetch(`http://localhost:${SITE}/c/${account.slug}`), fetch(url)]).then(([a, b]) => a.ok && b.status === 403, () => false); }
  if (!up) throw new Error("Site açılmadı, ayrıntı kayit.txt dosyasında.");
  writeStartPage(account);
  if (!quiet) spawn("explorer.exe", [startPage], { detached: true, stdio: "ignore" }).unref();
  console.log("\nHAZIR. Tarayıcıda başlangıç sayfası açıldı.\nBitince bu pencerede Enter'a basın.");
  process.stdin.once("data", () => void stop());
  // SIGHUP: the window was closed with its X.
  for (const s of ["SIGINT", "SIGHUP"]) process.on(s, () => void stop());
} catch (e) {
  console.error(e.message);
  await stop(1);
}
