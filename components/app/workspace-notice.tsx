"use client";

import { Loader2 } from "lucide-react";
import { useLang } from "@/components/i18n/language-provider";

/** Loading / error strip for pages backed by useWorkspace(). */
export function WorkspaceNotice({ loading, error }: { loading: boolean; error: string | null }) {
  const { lang } = useLang();

  if (error) {
    return (
      <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {lang === "tr" ? "İşlem tamamlanamadı, sayfayı yenileyip tekrar deneyin. Ayrıntı: " : "That didn't work. Reload and try again. Details: "}
        {error}
      </p>
    );
  }

  if (loading) {
    return (
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {lang === "tr" ? "Veriler yükleniyor…" : "Loading your workspace…"}
      </p>
    );
  }

  return null;
}
