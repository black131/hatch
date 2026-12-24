"use client";

import { useEffect } from "react";
import { useLang } from "@/components/i18n/language-provider";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  const tr = useLang().lang === "tr";
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{tr ? "Bir şeyler ters gitti" : "Something went wrong"}</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{tr ? "Sayfayı yenileyip tekrar deneyin." : "Reload the page and try again."}</p>
        <button onClick={() => window.location.reload()} className="mt-5 cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
          {tr ? "Yenile" : "Reload"}
        </button>
      </div>
    </main>
  );
}
