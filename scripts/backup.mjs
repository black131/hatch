/**
 * Encrypted backup of the database and the CV files, kept on your computer.
 *
 *   npm run backup                      → writes a new file to the backup folder
 *   npm run backup -- check <file>      → proves the file opens and is complete
 *   npm run backup -- restore <file>    → puts back rows and CVs that are missing; never overwrites
 *
 * The password is asked for (or BACKUP_PASSWORD). It is stored nowhere: without it the file is useless.
 * Sign-in passwords are not part of the backup, Supabase doesn't hand them out.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline";
import { gunzipSync, gzipSync } from "node:zlib";
import { db, download, files, must, rows, sha } from "./data-common.mjs";

const MAGIC = Buffer.from("IKMETE01");
const key = (password, salt) => scryptSync(password, salt, 32, { N: 1 << 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });

async function askPassword(twice) {
  if (process.env.BACKUP_PASSWORD) return process.env.BACKUP_PASSWORD;
  const ask = (q) =>
    new Promise((done) => {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      process.stdout.write(q);
      rl._writeToOutput = () => {}; // don't show what is typed
      rl.question("", (a) => {
        rl.close();
        process.stdout.write("\n");
        done(a);
      });
    });
  const password = await ask("Yedek parolası (en az 12 karakter): ");
  if (password.length < 12) throw new Error("Parola en az 12 karakter olmalı.");
  if (twice && (await ask("Parolayı tekrar yazın: ")) !== password) throw new Error("Parolalar aynı değil.");
  return password;
}

function open(file, password) {
  const b = fs.readFileSync(file);
  if (!b.subarray(0, 8).equals(MAGIC)) throw new Error("Bu bir İk-Mete yedeği değil.");
  const d = createDecipheriv("aes-256-gcm", key(password, b.subarray(8, 24)), b.subarray(24, 36));
  d.setAuthTag(b.subarray(36, 52));
  let plain;
  try {
    plain = Buffer.concat([d.update(b.subarray(52)), d.final()]);
  } catch {
    throw new Error("Parola yanlış ya da dosya bozulmuş.");
  }
  const data = JSON.parse(gunzipSync(plain).toString("utf8"));
  for (const f of data.files) if (sha(Buffer.from(f.data, "base64")) !== f.sha) throw new Error("Yedekteki bir CV bozuk.");
  return data;
}

const summary = (d) => `${d.at} · ${d.accounts.length} hesap, ${d.jobs.length} ilan, ${d.candidates.length} aday, ${d.interviews.length} mülakat, ${d.files.length} CV`;

async function save() {
  const password = await askPassword(true);
  const accounts = [];
  for (let page = 1; ; page++) {
    const { users } = must(await db.auth.admin.listUsers({ page, perPage: 200 }));
    accounts.push(...users.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, user_metadata: u.user_metadata })));
    if (users.length < 200) break;
  }
  const data = {
    at: new Date().toISOString(),
    accounts,
    jobs: await rows("jobs", "id"),
    company_profiles: await rows("company_profiles", "owner_id"),
    workspace_seeds: await rows("workspace_seeds", "user_id"),
    candidates: await rows("candidates", "id"),
    interviews: await rows("interviews", "id"),
    files: [],
  };
  for (const f of await files()) {
    const b = await download(f.path);
    data.files.push({ ...f, sha: sha(b), data: b.toString("base64") });
  }
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(password, salt), iv);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(data))), c.final()]);
  const dir = process.env.BACKUP_DIR || path.join(os.homedir(), "ikmete-yedek");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `ikmete-${data.at.slice(0, 16).replace(/[:T]/g, "-")}.yedek`);
  fs.writeFileSync(file, Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), body]), { flag: "wx" });
  open(file, password); // read it back before calling it a backup
  console.log(`Yedek alındı ve doğrulandı: ${file}\n${summary(data)}`);
}

async function restore(file) {
  const data = open(file, await askPassword(false));
  console.log(summary(data));
  const alive = new Set();
  for (const a of data.accounts) if ((await db.auth.admin.getUserById(a.id)).data?.user) alive.add(a.id);
  const add = async (table, key, owner = "owner_id") => {
    const wanted = data[table].filter((r) => alive.has(r[owner]));
    let added = 0;
    for (let i = 0; i < wanted.length; i += 200) added += must(await db.from(table).upsert(wanted.slice(i, i + 200), { onConflict: key, ignoreDuplicates: true }).select(key)).length;
    console.log(`${table}: ${added} geri kondu, ${wanted.length - added} zaten vardı, ${data[table].length - wanted.length} atlandı (hesabı yok)`);
  };
  await add("workspace_seeds", "user_id", "user_id");
  await add("company_profiles", "owner_id");
  await add("jobs", "id");
  await add("candidates", "id");
  await add("interviews", "id");
  const have = new Set((await files()).map((f) => f.path));
  let put = 0;
  for (const f of data.files) {
    if (have.has(f.path) || !alive.has(f.path.split("/")[0])) continue;
    must(await db.storage.from("resumes").upload(f.path, Buffer.from(f.data, "base64"), { contentType: f.type }));
    put++;
  }
  console.log(`CV: ${put} geri kondu`);
}

const [command = "save", file] = process.argv.slice(2);
try {
  if (command === "save") await save();
  else if (command === "check" && file) console.log("Yedek sağlam: " + summary(open(file, await askPassword(false))));
  else if (command === "restore" && file) await restore(file);
  else throw new Error("Kullanım: npm run backup [-- check <dosya> | -- restore <dosya>]");
} catch (e) {
  console.error("Hata: " + e.message);
  process.exitCode = 1;
}
