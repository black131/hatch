"use client";

import { Avatar } from "@/components/app/avatar";
import { ScoreBadge } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { STAGES, STAGE_META } from "@/lib/demo/data";

/* ── Inline-SVG fake-company wordmarks for the trusted-by row ───────────────── */
export function CompanyMark({ name }: { name: string }) {
  const glyphs: Record<string, React.ReactNode> = {
    Northwind: <path d="M3 17 L9 4 L12 11 L15 4 L21 17" />,
    Parable: <circle cx="12" cy="11" r="7" />,
    Formwork: <path d="M4 5 h16 v4 h-6 v9 h-4 v-9 h-6 z" />,
    Cedarworks: <path d="M12 3 L20 18 H4 Z M12 9 L16 17 H8 Z" />,
    Lumen: <path d="M6 4 v14 h10" />,
    Harvest: <path d="M12 4 c5 4 5 10 0 14 c-5 -4 -5 -10 0 -14 z" />,
    Brightline: <path d="M4 12 h16 M12 5 v14" />,
    Meridian: <path d="M4 18 L9 6 L12 14 L15 6 L20 18" />,
  };
  return (
    <span className="inline-flex items-center gap-2 text-muted-foreground/70">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {glyphs[name]}
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">{name}</span>
    </span>
  );
}

/* ── Hero product-preview: a compact pipeline kanban with scored candidates ─── */
const PREVIEW = [
  { stage: "applied" as const, cards: [{ name: "Jonas Weber", role: "Backend", score: 82 }, { name: "Tom Becker", role: "Frontend", score: 71 }] },
  { stage: "screening" as const, cards: [{ name: "Daniel Okafor", role: "Frontend", score: 88 }, { name: "Ravi Sharma", role: "Backend", score: 81 }] },
  { stage: "interview" as const, cards: [{ name: "Maya Rodriguez", role: "Frontend", score: 94 }] },
];

export function ProductPreview() {
  const { t, lang } = useLang();
  return (
    <div className="w-full rounded-2xl border border-border bg-card p-4 shadow-pop sm:p-5">
      {/* mini header */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[12px] font-semibold leading-tight">{lang === "tr" ? "Aday pipeline'ı" : "Candidate pipeline"}</p>
          <p className="text-[10.5px] text-muted-foreground">Senior Frontend Engineer · 23 {lang === "tr" ? "aday" : "applicants"}</p>
        </div>
        <span className="rounded-full bg-success/10 px-2 py-0.5 text-[9.5px] font-semibold text-success">{lang === "tr" ? "Canlı" : "Live"}</span>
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
