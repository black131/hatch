import type { Metadata } from "next";
import { LegalEmail, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Çerez Politikası · İk-Mete", description: "İk-Mete'nin kullandığı zorunlu çerezler ve tarayıcı kayıtları.", alternates: { canonical: "/cerez" } };

const ROWS = [
  ["sb-…-auth-token", "Çerez", "Giriş yaptığınızda oturumunuzu açık tutar. Uzun olduğunda parçalara bölünebilir.", "En fazla 400 gün; çıkış yapınca silinir"],
  ["sb-…-code-verifier", "Çerez", "E-posta onay bağlantısının sizden geldiğini doğrular.", "Onay tamamlanınca silinir"],
  ["lang", "Tarayıcı kaydı", "Seçtiğiniz dili hatırlar.", "Siz silene kadar"],
  ["theme", "Tarayıcı kaydı", "Açık veya koyu görünüm tercihini hatırlar.", "Siz silene kadar"],
];

export default function Page() {
  return (
    <LegalPage
      current="/cerez"
      title="Çerez Politikası"
      intro={<p>İk-Mete yalnızca sitenin çalışması için gereken çerezleri kullanır. <b>Reklam, izleme veya istatistik çerezi yoktur</b>; bu yüzden onay penceresi de gösterilmez.</p>}
      sections={[
        {
          title: "Kullanılan çerezler ve kayıtlar",
          body: (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[560px] text-left text-[13.5px]">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>{["Ad", "Tür", "Ne işe yarar", "Süre"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r[0]} className="border-t border-border align-top">{r.map((c, i) => <td key={i} className={`px-3 py-2 ${i ? "" : "whitespace-nowrap font-medium text-foreground"}`}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        { title: "Hukuki sebep", body: <p>Bu kayıtlar, istediğiniz hizmetin sunulabilmesi için zorunludur ve KVKK m. 5/2-c ile m. 5/2-f kapsamında, açık rıza aranmadan kullanılır.</p> },
        { title: "Nasıl silersiniz?", body: <p>Tarayıcınızın ayarlarından bu siteye ait çerezleri ve site verilerini silebilirsiniz. Oturum çerezini silerseniz yeniden giriş yapmanız gerekir.</p> },
        { title: "Değişiklikler", body: <p>Zorunlu olmayan bir çerez eklenirse bu sayfa güncellenir ve çerez kullanılmadan önce onayınız istenir. Sorularınız için: <LegalEmail /></p> },
      ]}
    />
  );
}
