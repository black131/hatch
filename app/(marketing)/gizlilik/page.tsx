import type { Metadata } from "next";
import { ControllerCard, LegalEmail, LegalPage, ProviderTable } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Gizlilik Politikası · İk-Mete", description: "İk-Mete hangi verileri nerede saklar, kimlerle paylaşır ve ne zaman siler.", alternates: { canonical: "/gizlilik" } };

export default function Page() {
  return (
    <LegalPage
      current="/gizlilik"
      title="Gizlilik Politikası"
      intro={<p>Bu sayfa, verilerin İk-Mete&apos;de nerede durduğunu, kimlere gittiğini ve ne zaman silindiğini anlatır. Kanundaki haklarınız KVKK Aydınlatma Metni&apos;ndedir.</p>}
      sections={[
        { title: "Kim işletiyor?", body: <ControllerCard /> },
        {
          title: "Aday verileri kime ait?",
          body: (
            <p>
              Aday kayıtları ve CV&apos;ler, onları ekleyen veya başvuruyu alan şirketin hesabına aittir. Her hesap yalnızca kendi kayıtlarını görür; bu ayrım veritabanı kurallarıyla sağlanır.
              Teknik destek ve bakım için sistemi işleten kişinin veritabanına yönetici erişimi vardır; bu erişim yalnızca hizmeti çalıştırmak ve sorunları gidermek için kullanılır.
            </p>
          ),
        },
        {
          title: "Hangi hizmetler kullanılıyor?",
          body: (
            <>
              <ProviderTable />
              <p>
                Kendi sunucusunu bağlayan şirketlerde aday kayıtları, mülakatlar ve CV&apos;ler Supabase&apos;de değil, o şirketin sunucusunda şifreli olarak saklanır ve yapay zekâya gönderilmez. Kayıtlar panelde
                açılırken Vercel üzerinden geçer; CV dosyaları geçmez. Supabase&apos;de yalnızca kayıt numaraları ve işlem zamanları kalır.
              </p>
            </>
          ),
        },
        {
          title: "Yapay zekâya ne gidiyor?",
          body: (
            <ul>
              <li>Hesap sahibi bir CV&apos;yi puanlattığında dosyanın <b>tamamı</b> Google Gemini&apos;ye gönderilir. CV&apos;de yazan ad, telefon ve benzeri bilgiler de buna dâhildir.</li>
              <li>İk-Mete, Gemini&apos;nin ücretsiz sürümünü kullanabilir. Google&apos;ın koşullarına göre bu sürümde gönderilen içerik Google ürünlerini geliştirmek için kullanılabilir ve insan denetçiler tarafından okunabilir.</li>
              <li>Kariyer sayfasından gelen başvurular, aday ayrıca onay vermedikçe yapay zekâya gönderilmez.</li>
              <li>Google&apos;a gönderilmiş bir kopya, adayın İk-Mete&apos;den silinmesiyle Google&apos;dan silinmez.</li>
            </ul>
          ),
        },
        {
          title: "Özel nitelikli veriler",
          body: (
            <p>
              Sağlık, engel durumu, din, siyasi görüş, dernek veya sendika üyeliği ve ceza mahkûmiyeti gibi bilgiler KVKK m. 6&apos;ya göre özel nitelikli veridir. Başvuru formunda bu bilgiler istenmez ve
              adaylardan CV&apos;lerinden çıkarmaları rica edilir. Hesap sahipleri, bu bilgileri içeren CV&apos;leri yapay zekâ ile puanlatmamalıdır.
            </p>
          ),
        },
        {
          title: "Saklama ve silme",
          body: (
            <ul>
              <li>Hesap sahibi bir adayı istediği an silebilir; kaydı, mülakatları ve CV dosyası birlikte silinir.</li>
              <li>Üzerinde 1 yıl boyunca hiçbir işlem yapılmayan aday kayıtları ve CV&apos;ler her gece çalışan bir görevle otomatik silinir. İşe alınanlar bu kuralın dışındadır.</li>
              <li>CV dosyaları sistemde adayın adıyla değil, rastgele görünen bir kodla saklanır.</li>
              <li>Hesabınızın tamamen silinmesi için <LegalEmail /> adresine yazın; en geç 30 gün içinde silinir. Hesaba ait aday kayıtları ve CV&apos;ler de aynı gece silinir. Şirketin kendi sunucusundaki kayıtlar şirkette kalır, onları şirket siler.</li>
            </ul>
          ),
        },
        {
          title: "Güvenlik",
          body: (
            <p>
              Site yalnızca şifreli bağlantıyla (HTTPS) çalışır. CV&apos;ler herkese açık olmayan bir alanda durur ve bir dakika geçerli bağlantılarla indirilir. Aday kayıtlarında yapılan işlemler kayıt altına alınır. Hiçbir sistem tamamen risksiz değildir; kişisel verileri
              etkileyen bir ihlal olursa ilgili kişilere ve Kurul&apos;a kanunun öngördüğü şekilde bildirim yapılır.
            </p>
          ),
        },
        { title: "Değişiklikler", body: <p>Bu metin değiştiğinde sayfanın başındaki tarih güncellenir. Sorularınız için: <LegalEmail /></p> },
      ]}
    />
  );
}
