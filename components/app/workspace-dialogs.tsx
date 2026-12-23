"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace } from "@/lib/data/workspace";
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

/** Renders whichever "new …" dialog the workspace has open. */
export function WorkspaceDialogs() {
  const { dialog, closeDialog } = useWorkspace();
  if (dialog === "job") return <NewJobDialog onClose={closeDialog} />;
  if (dialog === "candidate") return <NewCandidateDialog onClose={closeDialog} />;
  return null;
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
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
      });
      onClose();
    } catch (err) {
      setError((err as { message?: string })?.message ?? (tr ? "İlan kaydedilemedi." : "Couldn't save the role."));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={tr ? "Yeni ilan aç" : "Post a new role"}
      description={tr ? "İlan, adaylar ve pipeline için hemen kullanılabilir olur." : "The role is immediately available for candidates and the pipeline."}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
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

function NewCandidateDialog({ onClose }: { onClose: () => void }) {
  const { lang, t } = useLang();
  const { addCandidate, jobs, openDialog } = useWorkspace();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tr = lang === "tr";
  const activeJobs = jobs.filter((j) => j.status !== "closed");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaving(true);
    setError(null);
    try {
      await addCandidate({
        name: String(f.get("name") ?? ""),
        email: String(f.get("email") ?? ""),
        jobId: String(f.get("jobId") ?? ""),
        source: String(f.get("source") ?? "inbound") as Candidate["source"],
        location: String(f.get("location") ?? ""),
        experience: String(f.get("experience") ?? ""),
        score: Number(f.get("score") || 0),
        summary: String(f.get("summary") ?? ""),
      });
      onClose();
    } catch (err) {
      setError((err as { message?: string })?.message ?? (tr ? "Aday kaydedilemedi." : "Couldn't save the candidate."));
      setSaving(false);
    }
  }

  if (activeJobs.length === 0) {
    return (
      <Modal title={tr ? "Aday ekle" : "Add candidate"} onClose={onClose}>
        <p className="text-sm text-muted-foreground">
          {tr ? "Aday eklemek için önce açık bir ilan olmalı." : "You need an open role before adding candidates."}
        </p>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => openDialog("job")}>{tr ? "Önce ilan aç" : "Post a role first"}</Button>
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
            <textarea
              id="cand-summary"
              name="summary"
              maxLength={600}
              className={textareaClass}
              placeholder={tr ? "Öne çıkan deneyim, yetkinlik ve gözlemleriniz" : "Key experience, skills and your observations"}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {tr
            ? "AI skoru bağlandığında skor ve beceri kırılımı otomatik hesaplanacak. Şimdilik ön değerlendirmenizi girin."
            : "Once AI scoring is connected, the score and skill breakdown will be calculated automatically. For now, enter your own assessment."}
        </p>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            {tr ? "Vazgeç" : "Cancel"}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {tr ? "Adayı ekle" : "Add candidate"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
