"use client";

import { useRef, useState } from "react";
import { CalendarPlus, CheckCircle2, Download, FileUp, Loader2, Mail, Send, Sparkles, Video, XCircle } from "lucide-react";
import appConfig from "@/app.config";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace, type Interview } from "@/lib/data/workspace";
import { downloadIcs, formatWhen, googleCalendarUrl, interviewsDone, mailtoUrl, MODE_LABEL, wasInvited } from "@/lib/interviews";
import { meetingUrl } from "@/lib/links";
import { useNow } from "@/lib/use-now";
import { JOB_TEMPLATES } from "@/lib/job-templates";
import { isUnscored } from "@/lib/utils";
import { SOURCE_META, type Candidate, type Job } from "@/lib/demo/data";

const selectClass =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const textareaClass =
  "flex min-h-[88px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const JOB_STATUS_LABEL: Record<Job["status"], { tr: string; en: string }> = {
  open: { tr: "Açık", en: "Open" },
  interviewing: { tr: "Mülakatta", en: "Interviewing" },
  paused: { tr: "Duraklatıldı", en: "Paused" },
  closed: { tr: "Kapalı", en: "Closed" },
};

const errorText = (err: unknown, fallback: string) => (err as { message?: string })?.message || fallback;

/** Renders whichever dialog the workspace has open. */
export function WorkspaceDialogs() {
  const { dialog, closeDialog } = useWorkspace();
  switch (dialog?.type) {
    case "job":
      return <NewJobDialog onClose={closeDialog} />;
    case "candidate":
      return <NewCandidateDialog onClose={closeDialog} />;
    case "import":
      return <ImportResumesDialog onClose={closeDialog} />;
    case "editJob":
      return <EditJobDialog jobId={dialog.jobId} onClose={closeDialog} />;
    case "interview":
      return <InterviewDialog candidateId={dialog.candidateId} onClose={closeDialog} />;
    default:
      return null;
  }
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}

/* ── New role ──────────────────────────────────────────────────────────────── */

function fill(form: HTMLFormElement | null, key: string) {
  const template = JOB_TEMPLATES.find((j) => j.key === key);
  for (const name of ["title", "dept", "description", "requirements"] as const) {
    const field = form?.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.value = template?.[name] ?? "";
  }
}

function NewJobDialog({ onClose }: { onClose: () => void }) {
  const { lang } = useLang();
  const { addJob } = useWorkspace();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tr = lang === "tr";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaving(true);
    setError(null);
    try {
      await addJob({
        title: String(f.get("title") ?? ""),
        dept: String(f.get("dept") ?? ""),
        location: String(f.get("location") ?? ""),
        type: String(f.get("type") ?? ""),
        status: String(f.get("status") ?? "open") as Job["status"],
        requirements: String(f.get("requirements") ?? ""),
        description: String(f.get("description") ?? ""),
      });
      onClose();
    } catch (err) {
      setError(errorText(err, tr ? "İlan kaydedilemedi." : "Couldn't save the role."));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={tr ? "Yeni ilan aç" : "Post a new role"}
      description={tr ? "Kriterler, AI'ın CV'leri bu ilanla eşleştirirken kullandığı ölçütlerdir." : "The criteria are what the AI uses to match CVs to this role."}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="job-template">{tr ? "Hazır İSG şablonu (isteğe bağlı)" : "Health and safety template (optional, in Turkish)"}</Label>
          <select id="job-template" className={selectClass} defaultValue="" onChange={(e) => fill(e.currentTarget.form, e.currentTarget.value)}>
            <option value="">{tr ? "Şablonsuz, boş ilan" : "No template"}</option>
            {JOB_TEMPLATES.map((j) => (
              <option key={j.key} value={j.key}>
                {j.title}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            {tr ? "Şablon alanları doldurur, istediğinizi değiştirebilirsiniz. “Zorunlu:” ile başlayan nitelik CV'de yoksa aday 50 puanın altında kalır." : "A template fills the form; change anything you like. A CV that lacks a criterion starting with “Zorunlu:” (required) scores below 50."}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-title">{tr ? "Pozisyon adı" : "Job title"}</Label>
          <Input id="job-title" name="title" required maxLength={120} placeholder={tr ? "Örn. Kıdemli Muhasebe Uzmanı" : "e.g. Senior Accountant"} autoFocus />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="job-dept">{tr ? "Departman" : "Department"}</Label>
            <Input id="job-dept" name="dept" required maxLength={60} placeholder={tr ? "Örn. Finans" : "e.g. Finance"} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="job-location">{tr ? "Lokasyon" : "Location"}</Label>
            <Input id="job-location" name="location" required maxLength={60} placeholder={tr ? "Örn. İstanbul / Hibrit" : "e.g. Istanbul / Hybrid"} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="job-type">{tr ? "Çalışma şekli" : "Employment type"}</Label>
            <select id="job-type" name="type" className={selectClass} defaultValue={tr ? "Tam zamanlı" : "Full-time"}>
              {(tr ? ["Tam zamanlı", "Yarı zamanlı", "Sözleşmeli", "Stajyer"] : ["Full-time", "Part-time", "Contract", "Internship"]).map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="job-status">{tr ? "Durum" : "Status"}</Label>
            <select id="job-status" name="status" className={selectClass} defaultValue="open">
              {(Object.keys(JOB_STATUS_LABEL) as Job["status"][]).map((s) => (
                <option key={s} value={s}>
                  {tr ? JOB_STATUS_LABEL[s].tr : JOB_STATUS_LABEL[s].en}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-desc">{tr ? "İlan metni (kariyer sayfasında görünür)" : "Job ad (shown on the careers page)"}</Label>
          <textarea
            id="job-desc"
            name="description"
            maxLength={4000}
            className={textareaClass}
            placeholder={tr ? "Rolün amacı, ekip, sorumluluklar ve neler sunduğunuz" : "What the role is about, the team, responsibilities and what you offer"}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-req">{tr ? "Aranan nitelikler" : "Criteria"}</Label>
          <textarea
            id="job-req"
            name="requirements"
            maxLength={2000}
            className={textareaClass}
            placeholder={tr ? "Örn. En az 5 yıl muhasebe deneyimi; SAP; IFRS bilgisi; ileri Excel; YMM süreçlerine hâkimiyet" : "e.g. 5+ years in accounting; SAP; IFRS; advanced Excel"}
          />
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            {tr ? "Vazgeç" : "Cancel"}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {tr ? "İlanı aç" : "Post role"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ── Edit a role's public ad text and AI criteria ─────────────────────────── */

function EditJobDialog({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const { lang, t } = useLang();
  const { jobs, updateJob } = useWorkspace();
  const job = jobs.find((j) => j.id === jobId);
  const [title, setTitle] = useState(job?.title ?? "");
  const [dept, setDept] = useState(job ? t(job.dept) : "");
  const [location, setLocation] = useState(job ? t(job.location) : "");
  const [description, setDescription] = useState(job?.description ?? "");
  const [requirements, setRequirements] = useState(job?.requirements ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tr = lang === "tr";
  if (!job) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateJob(jobId, { title, dept, location, description, requirements });
      onClose();
    } catch (err) {
      setError(errorText(err, tr ? "Kaydedilemedi." : "Couldn't save."));
      setSaving(false);
    }
  }

  return (
    <Modal title={tr ? `İlanı düzenle · ${job.title}` : `Edit role · ${job.title}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-title">{tr ? "Pozisyon adı" : "Job title"}</Label>
          <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} required pattern=".*\S.*" maxLength={120} autoFocus />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-dept">{tr ? "Departman" : "Department"}</Label>
            <Input id="edit-dept" value={dept} onChange={(e) => setDept(e.target.value)} required maxLength={60} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-location">{tr ? "Lokasyon" : "Location"}</Label>
            <Input id="edit-location" value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={60} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-desc">{tr ? "İlan metni (kariyer sayfasında görünür)" : "Job ad (shown on the careers page)"}</Label>
          <textarea id="edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={5} className={textareaClass} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-req">{tr ? "Aranan nitelikler (AI bu kriterlere göre puanlar)" : "Criteria (the AI scores against these)"}</Label>
          <textarea id="edit-req" value={requirements} onChange={(e) => setRequirements(e.target.value)} maxLength={2000} rows={5} className={textareaClass} />
          <p className="text-xs text-muted-foreground">{tr ? "Her kriteri noktalı virgülle ya da yeni satırla ayırın; kariyer sayfasında madde madde görünür." : "Separate criteria with semicolons or new lines; they show as a bullet list on the careers page."}</p>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {tr ? "Vazgeç" : "Cancel"}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {tr ? "Kaydet" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
/* ── Add one candidate (optionally with a CV) ─────────────────────────────── */

function NewCandidateDialog({ onClose }: { onClose: () => void }) {
  const { lang, t } = useLang();
  const { addCandidate, uploadResume, screenCandidate, jobs, openDialog, aiConfigured, live } = useWorkspace();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tr = lang === "tr";
  const activeJobs = jobs.filter((j) => j.status !== "closed");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("resume") as File | null;
    const hasFile = file && file.size > 0;
    setError(null);
    setSaving(tr ? "Kaydediliyor…" : "Saving…");
    let created: Candidate | null = null;
    try {
      created = await addCandidate({
        name: String(f.get("name") ?? ""),
        email: String(f.get("email") ?? ""),
        jobId: String(f.get("jobId") ?? ""),
        source: String(f.get("source") ?? "inbound") as Candidate["source"],
        location: String(f.get("location") ?? ""),
        experience: String(f.get("experience") ?? ""),
        score: Number(f.get("score") || 0),
        summary: String(f.get("summary") ?? ""),
      });
      if (hasFile) {
        setSaving(tr ? "CV yükleniyor…" : "Uploading CV…");
        await uploadResume(created.id, file);
        if (aiConfigured && f.get("screen")) {
          setSaving(tr ? "AI değerlendiriyor…" : "AI is screening…");
          await screenCandidate(created.id);
        }
      }
      onClose();
    } catch (err) {
      const msg = errorText(err, tr ? "Aday kaydedilemedi." : "Couldn't save the candidate.");
      setError(created ? (tr ? `Aday eklendi ama: ${msg}` : `Candidate added, but: ${msg}`) : msg);
      setSaving(null);
    }
  }

  if (activeJobs.length === 0) {
    return (
      <Modal title={tr ? "Aday ekle" : "Add candidate"} onClose={onClose}>
        <p className="text-sm text-muted-foreground">
          {tr ? "Aday eklemek için önce açık bir ilan olmalı." : "You need an open role before adding candidates."}
        </p>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => openDialog({ type: "job" })}>{tr ? "Önce ilan aç" : "Post a role first"}</Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={tr ? "Aday ekle" : "Add candidate"}
      description={tr ? "Aday, seçtiğiniz ilanın Başvuru aşamasına eklenir." : "The candidate is added to the Applied stage of the chosen role."}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cand-name">{tr ? "Ad soyad" : "Full name"}</Label>
            <Input id="cand-name" name="name" required maxLength={80} autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cand-email">{tr ? "E-posta" : "Email"}</Label>
            <Input id="cand-email" name="email" type="email" required maxLength={120} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="cand-job">{tr ? "Başvurduğu ilan" : "Role applied for"}</Label>
            <select id="cand-job" name="jobId" required className={selectClass} defaultValue={activeJobs[0]?.id}>
              {activeJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {t(j.dept)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cand-source">{tr ? "Kaynak" : "Source"}</Label>
            <select id="cand-source" name="source" className={selectClass} defaultValue="careers">
              {Object.entries(SOURCE_META).map(([key, label]) => (
                <option key={key} value={key}>
                  {t(label)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cand-score">{tr ? "Ön değerlendirme skoru (0–100)" : "Initial score (0–100)"}</Label>
            <Input id="cand-score" name="score" type="number" min={0} max={100} step={1} defaultValue={50} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cand-location">{tr ? "Lokasyon" : "Location"}</Label>
            <Input id="cand-location" name="location" maxLength={60} placeholder={tr ? "Örn. Ankara" : "e.g. Ankara"} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cand-exp">{tr ? "Deneyim" : "Experience"}</Label>
            <Input id="cand-exp" name="experience" maxLength={30} placeholder={tr ? "Örn. 5 yıl" : "e.g. 5 yrs"} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="cand-summary">{tr ? "Kısa özet" : "Short summary"}</Label>
            <textarea id="cand-summary" name="summary" maxLength={600} className={textareaClass} placeholder={tr ? "Öne çıkan deneyim, yetkinlik ve gözlemleriniz" : "Key experience, skills and your observations"} />
          </div>
          {live && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cand-resume">{tr ? "CV (PDF veya DOCX, en fazla 10 MB)" : "CV (PDF or DOCX, max 10 MB)"}</Label>
              <Input id="cand-resume" name="resume" type="file" accept=".pdf,.docx" className="h-auto py-2" />
              {aiConfigured && (
                <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <input type="checkbox" name="screen" defaultChecked className="h-4 w-4 accent-[var(--color-primary)]" />
                  {tr ? "CV yüklenirse AI ile puanla: CV Google Gemini'ye gönderilir, skor ve özetin yerini alır" : "If a CV is attached, score it with AI: it is sent to Google Gemini and replaces score and summary"}
                </label>
              )}
            </div>
          )}
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            {tr ? "Vazgeç" : "Cancel"}
          </Button>
          <Button type="submit" disabled={saving !== null}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ?? (tr ? "Adayı ekle" : "Add candidate")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ── Bulk CV import: AI reads each CV and files it under the best role ──── */

type ImportRow = { file: File; status: "queued" | "working" | "done" | "error"; message?: string; candidate?: Candidate };

function ImportResumesDialog({ onClose }: { onClose: () => void }) {
  const { lang, t } = useLang();
  const { importResume, aiConfigured, cvStays, jobs, live } = useWorkspace();
  const tr = lang === "tr";
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [source, setSource] = useState<Candidate["source"]>("inbound");
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const openJobs = jobs.filter((j) => j.status !== "closed");

  function addFiles(list: FileList | null) {
    if (!list) return;
    const picked = Array.from(list).filter((f) => /\.(pdf|docx)$/i.test(f.name));
    setRows((r) => [...r, ...picked.map((file) => ({ file, status: "queued" as const }))].slice(0, 30));
  }

  async function run() {
    setRunning(true);
    const queue = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.status === "queued" || r.status === "error");
    const update = (i: number, patch: Partial<ImportRow>) => setRows((rs) => rs.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
    // Two at a time: fast enough, gentle on rate limits.
    let next = 0;
    async function worker() {
      while (next < queue.length) {
        const { r, i } = queue[next++];
        update(i, { status: "working", message: undefined });
        try {
          const candidate = await importResume(r.file, source);
          update(i, { status: "done", candidate });
        } catch (err) {
          update(i, { status: "error", message: errorText(err, tr ? "Hata" : "Error") });
        }
      }
    }
    await Promise.all([worker(), worker()]);
    setRunning(false);
  }

  const pending = rows.some((r) => r.status === "queued" || r.status === "error");
  const blocked = !live ? (tr ? "CV içe aktarmak için giriş yapmış olmanız gerekir." : "Sign in to import CVs.") : cvStays ? (tr ? "CV'ler şirketinizin kendi sunucusunda kalıyor ve yapay zekâya gönderilmiyor. Bu yüzden toplu aktarma kapalı. Adayı \"Aday ekle\" ile, CV'siyle birlikte ekleyin." : "CVs stay on your company's own server and are not sent to the AI, so bulk import is off. Use \"Add candidate\" and attach the CV there.") : !aiConfigured ? (tr ? "AI henüz bağlı değil. Yönetici Gemini API anahtarını eklediğinde bu özellik açılır." : "AI isn't connected yet. It turns on once the Gemini API key is added.") : openJobs.length === 0 ? (tr ? "Eşleştirme için önce açık bir ilan oluşturun." : "Create an open role first to match against.") : null;

  return (
    <Modal
      title={tr ? "CV'leri içe aktar" : "Import CVs"}
      description={
        tr
          ? "Gemini her CV'yi okur, açık ilanların kriterlerine göre puanlar ve adayı en uygun ilanın Başvuru aşamasına ekler."
          : "Gemini reads each CV, scores it against your open roles' criteria and adds the candidate to the best-matching role."
      }
      onClose={running ? () => {} : onClose}
    >
      {blocked ? (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-3 text-sm text-muted-foreground">{blocked}</p>
      ) : (
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${dragging ? "border-primary bg-primary/[0.05]" : "border-border hover:border-primary/50"}`}
          >
            <FileUp className="h-6 w-6 text-primary" />
            <p className="text-sm font-medium">{tr ? "CV dosyalarını buraya bırakın ya da seçin" : "Drop CV files here or browse"}</p>
            <p className="text-xs text-muted-foreground">{tr ? "PDF veya DOCX · dosya başına 10 MB · tek seferde 30 dosya" : "PDF or DOCX · 10 MB each · up to 30 files"}</p>
            <input ref={inputRef} type="file" accept=".pdf,.docx" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          </div>

          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            {tr
              ? "CV'nin tamamı puanlama için yurt dışındaki Google Gemini'ye gönderilir. Yalnızca bilgilendirdiğiniz adayların CV'lerini yükleyin; sağlık, dernek veya sendika üyeliği gibi özel nitelikli bilgi içerenleri yüklemeyin."
              : "The whole CV is sent to Google Gemini, outside Türkiye, to be scored. Only upload CVs of people you have informed, and none with sensitive details such as health or union membership."}
          </p>

          <div className="flex items-center gap-3">
            <Label htmlFor="import-source" className="shrink-0">{tr ? "Kaynak" : "Source"}</Label>
            <select id="import-source" value={source} onChange={(e) => setSource(e.target.value as Candidate["source"])} className={selectClass}>
              {Object.entries(SOURCE_META).map(([key, label]) => (
                <option key={key} value={key}>
                  {t(label)}
                </option>
              ))}
            </select>
          </div>

          {rows.length > 0 && (
            <ul className="max-h-64 space-y-1.5 overflow-y-auto">
              {rows.map((r, i) => {
                const job = r.candidate ? jobs.find((j) => j.id === r.candidate!.jobId) : undefined;
                return (
                  <li key={i} className="flex items-start gap-2.5 rounded-lg border border-border px-3 py-2 text-[13px]">
                    {r.status === "working" ? (
                      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" />
                    ) : r.status === "done" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : r.status === "error" ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    ) : (
                      <FileUp className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{r.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.status === "queued" && (tr ? "Sırada" : "Queued")}
                        {r.status === "working" && (tr ? "Yükleniyor ve AI değerlendiriyor…" : "Uploading and screening…")}
                        {r.status === "done" && r.candidate && isUnscored(r.candidate) && (tr ? "Kaydedildi, puanlanmadı: AI şu an yoğun. Aday detayından “AI ile değerlendir”e basın." : "Saved without a score: the AI is busy. Use “Screen with AI” in the candidate details.")}
                        {r.status === "done" && r.candidate && !isUnscored(r.candidate) && `${r.candidate.name} → ${job?.title ?? r.candidate.role} · ${tr ? "skor" : "score"} ${r.candidate.score}`}
                        {r.status === "error" && <span className="text-destructive">{r.message}</span>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={running}>
              {rows.some((r) => r.status === "done") && !pending ? (tr ? "Kapat" : "Close") : tr ? "Vazgeç" : "Cancel"}
            </Button>
            <Button onClick={run} disabled={running || !pending}>
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {tr ? "AI ile eşleştir" : "Match with AI"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ── Schedule an interview, then send the invite ──────────────────────────── */

function defaultStart() {
  const d = new Date(Date.now() + 24 * 3600_000);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function InterviewDialog({ candidateId, onClose }: { candidateId: string; onClose: () => void }) {
  const { lang } = useLang();
  const { candidates, addInterview, user } = useWorkspace();
  const candidate = candidates.find((c) => c.id === candidateId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Interview | null>(null);
  const tr = lang === "tr";
  if (!candidate) return null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const local = String(f.get("startsAt") ?? "");
    const start = new Date(local);
    if (Number.isNaN(start.getTime())) {
      setError(tr ? "Geçerli bir tarih ve saat seçin." : "Pick a valid date and time.");
      return;
    }
    const mode = String(f.get("mode") ?? "online");
    let where = String(f.get("location") ?? "").trim();
    if (start.getTime() < Date.now()) {
      setError(tr ? "Seçtiğiniz tarih ve saat geçmişte kaldı. İleri bir zaman seçin." : "That date and time is in the past. Pick a later one.");
      return;
    }
    const link = mode === "online" ? meetingUrl(where) : where;
    if (link === null) {
      setError(tr ? "Bu adres tek bir toplantıya ait değil, adayla farklı toplantılara düşersiniz. Meet'te açılan toplantının meet.google.com/abc-defg-hij biçimindeki bağlantısını kopyalayın." : "This address isn't one specific meeting, so you and the candidate would end up in different ones. Copy the link that looks like meet.google.com/abc-defg-hij.");
      return;
    }
    if (mode === "online") where = link;
    if (mode === "online" && !where) {
      setError(tr ? "Online görüşme için geçerli bir bağlantı gerekli. “Meet oluştur”a basıp bağlantıyı kopyalayın, sonra “Yapıştır”a basın." : "An online interview needs a valid link. Use “New Meet”, copy the link, then press “Paste”.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const interview = await addInterview({
        candidateId,
        startsAt: start.toISOString(),
        durationMin: Number(f.get("duration") || 45),
        mode: String(f.get("mode") ?? "online") as Interview["mode"],
        location: where,
        interviewer: String(f.get("interviewer") ?? ""),
        notes: String(f.get("notes") ?? ""),
      });
      setCreated(interview);
    } catch (err) {
      setError(errorText(err, tr ? "Mülakat kaydedilemedi." : "Couldn't save the interview."));
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <Modal
        title={tr ? "Mülakat planlandı" : "Interview scheduled"}
        description={tr ? "Daveti adaya iletmek için bir yöntem seçin." : "Choose how to send the invite to the candidate."}
        onClose={onClose}
      >
        <p className="mb-4 rounded-lg bg-muted/50 px-3 py-2.5 text-sm">
          <b>{candidate.name}</b> · {formatWhen(created, lang)}
        </p>
        <InviteActions interview={created} candidate={candidate} />
        <div className="mt-5 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            {tr ? "Bitti" : "Done"}
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={tr ? `Mülakat planla · ${candidate.name}` : `Schedule interview · ${candidate.name}`} description={candidate.role} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="int-start">{tr ? "Tarih ve saat" : "Date and time"}</Label>
            <Input id="int-start" name="startsAt" type="datetime-local" required defaultValue={defaultStart()} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="int-duration">{tr ? "Süre" : "Duration"}</Label>
            <select id="int-duration" name="duration" className={selectClass} defaultValue="45">
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} {tr ? "dk" : "min"}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="int-mode">{tr ? "Görüşme şekli" : "Format"}</Label>
            <select id="int-mode" name="mode" className={selectClass} defaultValue="online">
              {(Object.keys(MODE_LABEL) as Interview["mode"][]).map((m) => (
                <option key={m} value={m}>
                  {MODE_LABEL[m][lang]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="int-interviewer">{tr ? "Görüşmeci" : "Interviewer"}</Label>
            <Input id="int-interviewer" name="interviewer" maxLength={80} defaultValue={user?.name ?? ""} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="int-location">{tr ? "Meet bağlantısı, adres veya telefon" : "Meet link, address or phone"}</Label>
            <div className="flex gap-2">
              <Input id="int-location" name="location" maxLength={300} placeholder={tr ? "https://meet.google.com/… ya da ofis adresi" : "https://meet.google.com/… or office address"} />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const text = (await navigator.clipboard.readText()).trim();
                    const el = document.getElementById("int-location") as HTMLInputElement | null;
                    if (el && text) el.value = meetingUrl(text) || text;
                  } catch {
                    /* clipboard blocked: the field can still be typed into */
                  }
                }}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-lg border border-border px-3 text-[13px] font-medium text-foreground/80 hover:bg-muted"
              >
                {tr ? "Yapıştır" : "Paste"}
              </button>
              <a
                href="https://meet.google.com/new"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium text-primary hover:bg-primary/10"
              >
                <Video className="h-4 w-4" />
                {tr ? "Meet oluştur" : "New Meet"}
              </a>
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              {tr ? "“Meet oluştur” yeni bir toplantı açar; oradaki bağlantıyı kopyalayıp bu alana yapıştırın." : "“New Meet” opens a fresh meeting; copy its link into this field."}
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="int-notes">{tr ? "Adaya not (davete eklenir)" : "Note for the candidate (added to the invite)"}</Label>
            <textarea id="int-notes" name="notes" maxLength={1000} className={textareaClass} placeholder={tr ? "Örn. Görüşme yaklaşık 15 dakikalık bir vaka çalışması içerecek." : "e.g. The interview includes a 15-minute case exercise."} />
          </div>
        </div>
        {!candidate.email && (
          <p className="text-xs text-warning-foreground">{tr ? "Bu adayın e-postası yok; davet bağlantıları alıcısız açılır." : "This candidate has no email; invite links will open without a recipient."}</p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {tr ? "Vazgeç" : "Cancel"}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
            {tr ? "Planla" : "Schedule"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** The three ways to deliver an invite, shared by the dialog and the interviews page. */
export function InviteActions({ interview, candidate, compact = false }: { interview: Interview; candidate: Candidate; compact?: boolean }) {
  const { lang } = useLang();
  const { jobs, user, company } = useWorkspace();
  const now = useNow();
  const tr = lang === "tr";
  // Nothing to invite anyone to once the interview has started.
  if (new Date(interview.startsAt).getTime() < now) return null;
  const ctx = {
    interview,
    candidate,
    job: jobs.find((j) => j.id === (interview.jobId ?? candidate.jobId)),
    organizer: { name: user?.name ?? "", email: user?.email ?? "" },
    company: company?.name || appConfig.name,
    lang,
  } as const;

  const base = compact
    ? "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium transition-colors"
    : "flex items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/60";

  return (
    <div className={compact ? "flex flex-wrap gap-1" : "space-y-2"}>
      <SendInviteEmail interview={interview} candidate={candidate} compact={compact} />
      <a href={googleCalendarUrl(ctx)} target="_blank" rel="noopener noreferrer" className={`${base} ${compact ? "text-primary hover:bg-primary/10" : ""}`}>
        <CalendarPlus className="h-4 w-4 shrink-0 text-primary" />
        {compact ? (
          "Google Takvim"
        ) : (
          <span>
            <b>{tr ? "Google Takvim ile davet gönder" : "Send invite with Google Calendar"}</b>
            <span className="block text-xs text-muted-foreground">
              {tr ? "Etkinlik aday davetli olarak açılır; Kaydet'e basınca Google daveti e-postayla gönderir." : "Opens the event with the candidate as guest; saving it makes Google email the invite."}
            </span>
          </span>
        )}
      </a>
      <a href={mailtoUrl(ctx)} className={`${base} ${compact ? "text-foreground/80 hover:bg-muted" : ""}`}>
        <Mail className="h-4 w-4 shrink-0 text-primary" />
        {compact ? (
          tr ? "E-posta" : "Email"
        ) : (
          <span>
            <b>{tr ? "E-posta taslağı aç" : "Open email draft"}</b>
            <span className="block text-xs text-muted-foreground">{tr ? "Davet metni hazır olarak e-posta programınızda açılır." : "Opens your mail app with the invite text filled in."}</span>
          </span>
        )}
      </a>
      <button type="button" onClick={() => downloadIcs(ctx)} className={`${base} cursor-pointer ${compact ? "text-foreground/80 hover:bg-muted" : "w-full"}`}>
        <Download className="h-4 w-4 shrink-0 text-primary" />
        {compact ? (
          ".ics"
        ) : (
          <span>
            <b>{tr ? "Takvim dosyası indir (.ics)" : "Download calendar file (.ics)"}</b>
            <span className="block text-xs text-muted-foreground">{tr ? "Outlook ve Apple Takvim ile çalışır; e-postaya ekleyebilirsiniz." : "Works with Outlook and Apple Calendar; attach it to an email."}</span>
          </span>
        )}
      </button>
    </div>
  );
}

/** Sends the interview invite: details, calendar file attached, Meet link. */
function SendInviteEmail({ interview, candidate, compact }: { interview: Interview; candidate: Candidate; compact: boolean }) {
  const { lang } = useLang();
  const { emailCandidate, live } = useWorkspace();
  const tr = lang === "tr";
  const [progress, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const state = wasInvited(candidate, interview.id) ? "sent" : progress;
  if (!live || candidate.rejectedAt) return null;
  if (!candidate.email)
    return compact ? null : <p className="rounded-xl border border-border px-3 py-2.5 text-xs text-muted-foreground">{tr ? "Bu adayın e-postası yok, doğrudan gönderilemez." : "No email on file, can't send directly."}</p>;

  async function send() {
    setState("sending");
    setError(null);
    try {
      await emailCandidate(candidate.id, { kind: "invite", interviewId: interview.id });
      setState("sent");
    } catch (err) {
      setError(errorText(err, tr ? "E-posta gönderilemedi." : "Couldn't send the email."));
      setState("idle");
    }
  }

  const label =
    state === "sent" ? (tr ? "Gönderildi ✓" : "Sent ✓") : tr ? (compact ? "Daveti gönder" : "Mülakat davetini gönder") : compact ? "Send invite" : "Send interview invite";

  if (compact)
    return (
      <>
        <button
          type="button"
          onClick={send}
          disabled={state !== "idle"}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-[12px] font-semibold text-primary-foreground disabled:opacity-60"
        >
          {state === "sending" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {label}
        </button>
        {error && <span role="alert" className="w-full text-[11.5px] text-destructive">{error}</span>}
      </>
    );

  return (
    <div>
      <button
        type="button"
        onClick={send}
        disabled={state !== "idle"}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-primary px-3 py-3 text-left text-sm text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-70"
      >
        {state === "sending" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : state === "sent" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Send className="h-4 w-4 shrink-0" />}
        <span>
          <b>{label}</b>
          <span className="block text-xs opacity-80">
            {state === "sent"
              ? tr
                ? `${candidate.email} adresine gitti.`
                : `Sent to ${candidate.email}.`
              : tr
                ? "Tarih, Meet bağlantısı ve takvim daveti (.ics) ekli e-posta adaya gider."
                : "The candidate gets the details, Meet link and a calendar invite (.ics)."}
          </span>
        </span>
      </button>
      {error && (
        <p role="alert" className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The outcome: explain the default mail, add an optional line, send. Emails wait until the interview is over. */
export function OutcomePanel({ kind, candidate, onDone }: { kind: "hire" | "reject"; candidate: Candidate; onDone: () => void }) {
  const { lang } = useLang();
  const { emailCandidate, setRejected, interviews, live } = useWorkspace();
  const now = useNow();
  const tr = lang === "tr";
  const hire = kind === "hire";
  const ready = interviewsDone(interviews.filter((i) => i.candidateId === candidate.id), now);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(withEmail: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (withEmail) await emailCandidate(candidate.id, { kind, extra: extra.trim() || undefined });
      else await setRejected(candidate.id, true);
      onDone();
    } catch (err) {
      setError(errorText(err, withEmail ? (tr ? "E-posta gönderilemedi." : "Couldn't send the email.") : tr ? "Kaydedilemedi." : "Couldn't save."));
    } finally {
      setBusy(false);
    }
  }

  const title = hire ? (tr ? `${candidate.name} kabul edilsin mi?` : `Accept ${candidate.name}?`) : tr ? `${candidate.name} reddedilsin mi?` : `Reject ${candidate.name}?`;
  const about = hire
    ? tr
      ? "Adaya olumlu sonuç bildirilir: teşekkür, birlikte ilerleme isteği ve koşulları konuşmak için iletişime geçeceğiniz. Aday “Teklif” aşamasına geçer. İsterseniz kişisel bir cümle ekleyin."
      : "Tells the candidate the good news: thanks, that you'd like to move forward, and that you'll be in touch about terms. Moves them to “Offer”. Add a personal line if you like."
    : tr
      ? "Nazik, standart bir ret metni gönderilir: teşekkür, kararın pozisyonun ihtiyaçlarına dayandığı ve ileride yeniden başvuru daveti. İsterseniz aşağıya kişisel bir cümle ekleyin."
      : "A courteous standard rejection goes out: thanks, a decision based on the role's needs, and an invitation to apply again. Add a personal line below if you like.";
  const wait = hire
    ? tr ? "Kabul e-postası mülakat bittikten sonra gönderilebilir." : "The acceptance email can be sent after the interview."
    : tr ? "Ret e-postası mülakat bittikten sonra gönderilebilir. Şimdi yalnızca e-postasız reddedebilirsiniz." : "The rejection email can be sent after the interview. For now you can only reject without email.";

  return (
    <div className={`space-y-2.5 rounded-xl border p-3 ${hire ? "border-success/40 bg-success/[0.05]" : "border-destructive/30 bg-destructive/[0.04]"}`}>
      <p className="text-[12.5px] font-semibold">{title}</p>
      {ready ? (
        <>
          <p className="text-[12px] leading-relaxed text-muted-foreground">{about}</p>
          <textarea
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            maxLength={500}
            rows={2}
            aria-label={tr ? "Ek cümle" : "Extra line"}
            placeholder={tr ? "İsteğe bağlı: kişisel bir not" : "Optional personal note"}
            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-[12.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </>
      ) : (
        <p className="text-[12px] leading-relaxed text-muted-foreground">{wait}</p>
      )}
      {!live && <p className="text-[12px] text-warning-foreground">{tr ? "Demo modunda e-posta gönderilmez." : "Emails aren't sent in demo mode."}</p>}
      {!candidate.email && <p className="text-[12px] text-warning-foreground">{tr ? "Bu adayın e-postası yok." : "No email on file."}</p>}
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {tr ? "Vazgeç" : "Cancel"}
        </Button>
        {!hire && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => decide(false)}>
            {tr ? "E-postasız reddet" : "Reject without email"}
          </Button>
        )}
        {ready && (
          <Button type="button" disabled={busy || !live || !candidate.email} onClick={() => decide(true)}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {hire ? (tr ? "Kabul e-postasını gönder" : "Send acceptance") : tr ? "Ret e-postasını gönder" : "Send rejection"}
          </Button>
        )}
      </div>
    </div>
  );
}
