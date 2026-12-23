"use client";

import { Avatar } from "@/components/app/avatar";
import { ScoreBadge } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { STAGES, STAGE_META } from "@/lib/demo/data";

/* ── Hero product-preview: a compact pipeline kanban with scored candidates ─── */
const PREVIEW = [
  { stage: "applied" as const, cards: [{ name: "Ahmet Demir", role: "Depo", score: 82 }, { name: "Zeynep Şahin", role: "Satış", score: 71 }] },
  { stage: "screening" as const, cards: [{ name: "Mehmet Kaya", role: "Muhasebe", score: 88 }, { name: "Ayşe Çelik", role: "Satış", score: 81 }] },
  { stage: "interview" as const, cards: [{ name: "Elif Yıldız", role: "Satış", score: 91 }] },
];

export function ProductPreview() {
  const { t, lang } = useLang();
  return (
    <div className="w-full rounded-2xl border border-border bg-card p-4 shadow-pop sm:p-5">
      {/* mini header */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[12px] font-semibold leading-tight">{lang === "tr" ? "Aday panosu" : "Candidate board"}</p>
          <p className="text-[10.5px] text-muted-foreground">{lang === "tr" ? "Satış Uzmanı · örnek veri" : "Sales Specialist · sample data"}</p>
        </div>
        <span className="rounded-full bg-success/10 px-2 py-0.5 text-[9.5px] font-semibold text-success">{lang === "tr" ? "Örnek" : "Sample"}</span>
      </div>

      {/* mini kanban */}
      <div className="grid grid-cols-3 gap-2">
        {PREVIEW.map((col) => {
          const meta = STAGE_META[col.stage];
          return (
            <div key={col.stage} className="rounded-lg border border-border bg-muted/30 p-1.5">
              <div className="mb-1.5 flex items-center gap-1 px-0.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                <span className="truncate text-[9.5px] font-semibold">{t(meta.label)}</span>
              </div>
              <div className="space-y-1.5">
                {col.cards.map((c) => (
                  <div key={c.name} className="rounded-md border border-border bg-card p-1.5">
                    <div className="flex items-center gap-1.5">
                      <Avatar name={c.name} size={18} />
                      <span className="min-w-0 flex-1 truncate text-[9.5px] font-semibold leading-tight">{c.name.split(" ")[0]}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="truncate text-[8px] text-muted-foreground">{c.role}</span>
                      <ScoreBadge score={c.score} className="scale-90" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* footer strip — the funnel of stages */}
      <div className="mt-3 flex items-center gap-1">
        {STAGES.map((s) => (
          <span key={s} className="h-1.5 flex-1 rounded-full" style={{ background: STAGE_META[s].color, opacity: 0.85 }} />
        ))}
      </div>
    </div>
  );
}
