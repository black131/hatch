import Link from "next/link";
import { LEGAL, LEGAL_LINKS } from "@/lib/legal";

/** Layout of the public legal pages. The texts are Turkish: that is the version that counts. */
export function LegalPage({ title, intro, current, sections }: { title: string; intro?: React.ReactNode; current: string; sections: { title: string; body: React.ReactNode }[] }) {
  return (
    <main lang="tr" className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Son güncelleme: {LEGAL.updated}</p>
      <nav aria-label="Yasal metinler" className="mt-5 flex flex-wrap gap-2 text-[13px]">
        {LEGAL_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={l.href === current ? "page" : undefined}
            className="rounded-full border border-border px-3 py-1.5 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-primary"
          >
            {l.tr}
          </Link>
        ))}
      </nav>
      {intro && <div className="mt-6 text-[15px] leading-relaxed text-foreground/85">{intro}</div>}
      <div className="mt-8 space-y-7 text-[14.5px] leading-relaxed text-foreground/85">
        {sections.map((s, i) => (
          <section key={s.title}>
            <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
              {i + 1}. {s.title}
            </h2>
            <div className="mt-2 space-y-3 [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  );
}

export function LegalEmail() {
  return (
    <a href={`mailto:${LEGAL.controller.email}`} className="font-medium text-primary underline underline-offset-2">
      {LEGAL.controller.email}
    </a>
  );
}

export function ControllerCard() {
  const { name, address } = LEGAL.controller;
  const rows: [string, React.ReactNode][] = [["Veri sorumlusu", name], ...(address ? [["Adres", address] as [string, string]] : []), ["E-posta", <LegalEmail key="e" />]];
  return (
    <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-border bg-muted/40 px-4 py-3 sm:grid-cols-[140px_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="break-words font-medium text-foreground max-sm:mb-2">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Every outside service that receives personal data, where it is, and what it gets. */
export function ProviderTable({ ai = "Hesap sahibinin puanlattığı CV'nin tamamı ve ilan şartları" }: { ai?: string }) {
  const rows = [
    ["Supabase", "Veritabanı, giriş sistemi ve CV dosyaları", "İrlanda (AB)", "Hesap, ilan, aday ve mülakat kayıtları, CV dosyaları"],
    ["Vercel", "Sitenin çalıştığı sunucu", "ABD", "Siteye gönderilen bilgiler işlenirken geçer; IP adresi ve erişim kayıtları"],
    ["Google (Gemini API)", "Yapay zekâ ile CV ön değerlendirmesi", "ABD ve Google'ın diğer ülkelerdeki sunucuları", ai],
    ["E-posta sağlayıcısı", "Davet ve sonuç e-postalarının gönderimi", "Yurt dışında olabilir", "Adayın adı, e-posta adresi ve mülakat bilgileri"],
  ];
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[560px] text-left text-[13.5px]">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>{["Hizmet", "Ne için", "Nerede", "Hangi veri"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-border align-top">
              {r.map((c, i) => <td key={i} className={`px-3 py-2 ${i ? "" : "font-medium text-foreground"}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Rights = () => (
  <ul>
    <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse bilgi isteme</li>
    <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme</li>
    <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme</li>
    <li>Eksik veya yanlış işlenmişse düzeltilmesini isteme</li>
    <li>Kanunun 7. maddesi çerçevesinde silinmesini veya yok edilmesini isteme</li>
    <li>Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme</li>
    <li>Verilerin yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme</li>
    <li>Kanuna aykırı işleme nedeniyle zarara uğrarsanız zararın giderilmesini isteme</li>
  </ul>
);
