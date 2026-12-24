"use client";

import { useState } from "react";
import { CheckCircle2, CircleDashed, Loader2, Mail, Sparkles, Trash2 } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace } from "@/lib/data/workspace";

export function SettingsClient({ ai, mail }: { ai: boolean; mail: boolean }) {
  const { lang, ui } = useLang();
  const { user, jobs, candidates, live, clearSamples } = useWorkspace();
  const tr = lang === "tr";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sampleJobs = jobs.filter((j) => j.sample).length;
  const sampleCandidates = candidates.filter((c) => c.sample).length;

  const services = [
    { icon: Sparkles, on: ai, name: tr ? "Yapay zekâ ile CV puanlama" : "AI CV scoring", hint: tr ? "CV'leri okur ve ilan kriterlerine göre puanlar." : "Reads CVs and scores them against your role criteria." },
    { icon: Mail, on: mail, name: tr ? "Adaylara e-posta" : "Candidate emails", hint: tr ? "Mülakat davetini, kabul ve ret e-postalarını gönderir." : "Sends interview invites, accept and rejection emails." },
  ];

  async function clear() {
    const question = tr
      ? `${sampleJobs} örnek ilan ve ${sampleCandidates} örnek aday silinsin mi? Bu işlem geri alınamaz. Kendi eklediğin adaylar silinmez.`
      : `Delete ${sampleJobs} sample roles and ${sampleCandidates} sample candidates? This can't be undone. Candidates you added are kept.`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setError(null);
    try {
      await clearSamples();
    } catch (e) {
      setError((e as { message?: string })?.message || ui.authGeneric);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{ui.account}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar name={user?.name || "?"} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{user?.name || "—"}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <LanguageToggle />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr ? "Hizmetler" : "Services"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {services.map((s) => (
            <div key={s.name} className="flex items-center gap-4 rounded-lg border border-border p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <s.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.hint}</p>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium ${s.on ? "text-success" : "text-muted-foreground"}`}>
                {s.on ? <CheckCircle2 className="h-4 w-4" /> : <CircleDashed className="h-4 w-4" />}
                {s.on ? (tr ? "Açık" : "On") : tr ? "Kapalı" : "Off"}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {live && sampleJobs + sampleCandidates > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{tr ? "Örnek veriler" : "Sample data"}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {tr
                ? `Hesabında ${sampleJobs} örnek ilan ve ${sampleCandidates} örnek aday var. Kariyer sayfanda yayınlanmazlar.`
                : `Your account has ${sampleJobs} sample roles and ${sampleCandidates} sample candidates. They are never published on your careers page.`}
            </p>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={clear} disabled={busy} className="gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {tr ? "Örnek verileri temizle" : "Clear sample data"}
            </Button>
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
