"use client";

import Link from "next/link";
import { useLang } from "@/components/i18n/language-provider";

export default function NotFound() {
  const tr = useLang().lang === "tr";
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="tnum text-5xl font-bold text-primary">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">{tr ? "Sayfa bulunamadı" : "Page not found"}</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {tr ? "Bağlantı hatalı olabilir ya da ilan yayından kaldırılmış olabilir." : "The link may be wrong, or the role may no longer be open."}
        </p>
        <Link href="/" className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
          {tr ? "Ana sayfaya dön" : "Back to home"}
        </Link>
      </div>
    </main>
  );
}
