import type { Metadata } from "next";
import Link from "next/link";
import { ControllerCard, LegalEmail, LegalPage, ProviderTable, Rights } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni · İk-Mete", description: "İk-Mete'nin 6698 sayılı Kanun kapsamındaki aydınlatma metni.", alternates: { canonical: "/kvkk" } };

export default function Page() {
  return (
    <LegalPage
      current="/kvkk"
      title="KVKK Aydınlatma Metni"
      intro={
        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu&apos;nun (KVKK) 10. maddesi uyarınca, İk-Mete&apos;de hesap açan kişileri ve siteyi ziyaret edenleri
          bilgilendirmek için hazırlandı. Bir şirketin kariyer sayfasından iş başvurusu yaptıysanız önce 2. bölümü okuyun.
        </p>
      }
      sections={[
        { title: "Veri sorumlusu", body: <><p>Hesap sahiplerinin ve ziyaretçilerin kişisel verileri bakımından veri sorumlusu:</p><ControllerCard /></> },
        {
          title: "İş başvurusu yapan adaylar",
          body: (
            <p>
              İk-Mete&apos;yi kullanan şirket, kendi adaylarının verileri bakımından <b>veri sorumlusudur</b>; İk-Mete bu verileri şirket adına saklayan ve işleyen <b>veri işleyendir</b>.
              Başvurduğunuz şirketin aydınlatma metni, başvuru formunda ve şirketin kariyer sayfasının altında yer alır. Taleplerinizi önce o şirkete iletin; bize ulaşan talepleri
              ilgili şirkete yönlendiririz. Bazı şirketler aday kayıtlarını ve CV&apos;leri kendi sunucusunda tutar; bu durumda kayıtların nerede durduğu o şirketin aydınlatma metninde yazar.
            </p>
          ),
        },
        {
          title: "İşlenen kişisel veriler",
          body: (
            <ul>
              <li><b>Hesap bilgileri:</b> ad soyad, e-posta adresi, şifre (yalnızca geri döndürülemez özeti saklanır), kayıt ve son giriş zamanı</li>
              <li><b>Onay kayıtları:</b> kullanım koşullarını kabul ettiğiniz zaman ve gördüğünüz metnin sürümü</li>
              <li><b>Şirket bilgileri:</b> şirket adı, tanıtım yazısı, web sitesi ve iletişim e-postası</li>
              <li><b>İşlem güvenliği:</b> IP adresi, erişim ve hata kayıtları, oturum bilgisi, aday kayıtlarında hangi hesabın ne zaman işlem yaptığı</li>
            </ul>
          ),
        },
        {
          title: "İşleme amaçları ve hukuki sebepler",
          body: (
            <ul>
              <li>Hesabın açılması ve hizmetin sunulması: sözleşmenin kurulması veya ifası (KVKK m. 5/2-c)</li>
              <li>Sitenin güvenliği, kötüye kullanımın önlenmesi ve hataların giderilmesi: temel haklarınıza zarar vermemek kaydıyla meşru menfaat (m. 5/2-f)</li>
              <li>Yetkili kurumların taleplerinin karşılanması: hukuki yükümlülük (m. 5/2-ç)</li>
            </ul>
          ),
        },
        { title: "Toplama yöntemi", body: <p>Veriler; kayıt ve ayar formları ile sitenin kullanımı sırasında oluşan teknik kayıtlar üzerinden, elektronik ortamda toplanır.</p> },
        {
          title: "Aktarılan taraflar ve yurt dışına aktarım",
          body: (
            <>
              <p>İk-Mete aşağıdaki hizmetlerle çalışır. Bu hizmetlerin sunucuları Türkiye&apos;de değildir; yani siteyi kullandığınızda kişisel veriler <b>yurt dışına aktarılır</b>.</p>
              <ProviderTable />
              <p>
                Yurt dışına aktarım KVKK&apos;nın 9. maddesine tabidir. Hangi hizmet için hangi aktarım güvencesinin kullanıldığını öğrenmek için <LegalEmail /> adresine yazabilirsiniz.
                Veriler ayrıca kanunun gerektirdiği hâllerde yetkili kamu kurumlarıyla paylaşılır. Reklam amacıyla kimseyle paylaşılmaz, satılmaz.
              </p>
            </>
          ),
        },
        {
          title: "Yapay zekâ kullanımı",
          body: (
            <p>
              CV ön değerlendirmesinde <b>Google Gemini</b> kullanılır. Hesap sahibi bir CV&apos;yi puanlattığında dosyanın içeriği ve ilan şartları Google&apos;a gönderilir, dönen puan ve özet İk-Mete&apos;ye kaydedilir.
              Puan yalnızca bir öneridir; aday kabulü veya reddi kendiliğinden yapılmaz, kararı her zaman bir insan verir. Ayrıntılar <Link href="/gizlilik" className="font-medium text-primary underline underline-offset-2">Gizlilik Politikası</Link>&apos;ndadır.
            </p>
          ),
        },
        {
          title: "Saklama süresi",
          body: (
            <ul>
              <li>Hesap ve şirket bilgileri hesap açık kaldığı sürece saklanır; silme talebiniz üzerine en geç 30 gün içinde silinir.</li>
              <li>Üzerinde 1 yıl boyunca hiçbir işlem yapılmayan aday kayıtları ve CV dosyaları otomatik olarak silinir. İşe alınanların kaydı bu kuralın dışındadır.</li>
              <li>Aday kayıtlarındaki işlemlerin kaydı 2 yıl saklanır. Bu kayıtta ad veya iletişim bilgisi değil, yalnızca kayıt numaraları bulunur.</li>
            </ul>
          ),
        },
        { title: "Haklarınız (KVKK m. 11)", body: <Rights /> },
        {
          title: "Başvuru yöntemi",
          body: (
            <p>
              Taleplerinizi <LegalEmail /> adresine{LEGAL.controller.address ? " veya yukarıdaki posta adresine yazılı olarak" : ""} iletebilirsiniz. Hesabınızın kayıtlı olduğu e-posta adresinden yazın ve
              ad soyadınız ile talebinizi açıkça belirtin; gerekirse kimliğinizi doğrulamak için ek bilgi isteyebiliriz. Talepler en geç 30 gün içinde ücretsiz
              sonuçlandırılır; işlem ayrıca bir maliyet gerektirirse Kurul tarifesindeki ücret alınabilir. Sonuçtan memnun kalmazsanız Kişisel Verileri Koruma Kurulu&apos;na şikâyette bulunabilirsiniz.
            </p>
          ),
        },
      ]}
    />
  );
}
