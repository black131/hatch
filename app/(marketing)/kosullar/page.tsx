import type { Metadata } from "next";
import Link from "next/link";
import { ControllerCard, LegalEmail, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Kullanım Koşulları · İk-Mete", description: "İk-Mete'yi kullanırken geçerli olan koşullar.", alternates: { canonical: "/kosullar" } };

export default function Page() {
  return (
    <LegalPage
      current="/kosullar"
      title="Kullanım Koşulları"
      intro={<p>İk-Mete&apos;de hesap açarak bu koşulları kabul etmiş olursunuz.</p>}
      sections={[
        { title: "Hizmeti sunan", body: <ControllerCard /> },
        { title: "Hizmet", body: <p>İk-Mete; ilan açma, başvuru toplama, CV&apos;leri yapay zekâ desteğiyle ön değerlendirme, mülakat planlama ve adaylara e-posta gönderme aracıdır. Hizmet geliştirilmeye devam eder; özellikler değişebilir, günlük kullanım sınırları uygulanabilir.</p> },
        {
          title: "Hesabınız",
          body: (
            <ul>
              <li>Doğru bilgiyle, kendinize ait veya kullanmaya yetkili olduğunuz bir e-posta adresiyle kayıt olun.</li>
              <li>Şifrenizi koruyun; hesabınızda yapılan işlemlerden siz sorumlusunuz.</li>
              <li>Yetkisiz kullanım fark ederseniz hemen <LegalEmail /> adresine yazın.</li>
            </ul>
          ),
        },
        {
          title: "Aday verilerinde sorumluluğunuz",
          body: (
            <>
              <p>Kendi adaylarınızın verileri bakımından <b>veri sorumlusu sizsiniz</b>. Buna göre:</p>
              <ul>
                <li>Adayları KVKK m. 10&apos;a göre bilgilendirin. Kariyer sayfanızdaki aydınlatma metni bir başlangıçtır; kendi durumunuza uygunluğunu kontrol edin.</li>
                <li>Yalnızca işe alım için gereken verileri toplayın; bilgilendirmediğiniz kişilerin CV&apos;lerini yüklemeyin.</li>
                <li>Sağlık, dernek veya sendika üyeliği gibi özel nitelikli bilgi içeren CV&apos;leri yapay zekâ ile puanlatmayın.</li>
                <li>Verilerin <Link href="/kvkk" className="font-medium text-primary underline underline-offset-2">Aydınlatma Metni</Link>&apos;nde sayılan yurt dışı hizmetlere aktarıldığını bilin ve KVKK m. 9 yükümlülüklerinizi yerine getirin.</li>
                <li>Adayların m. 11 kapsamındaki taleplerini süresinde yanıtlayın.</li>
              </ul>
            </>
          ),
        },
        { title: "Yapay zekâ sonuçları", body: <p>Puanlar ve özetler hatalı veya eksik olabilir. Öneri niteliğindedir, tek başına işe alma veya eleme gerekçesi yapılmamalıdır. Belge ve yeterlilikleri kendiniz doğrulayın. Son karar size aittir.</p> },
        {
          title: "Yasak kullanım",
          body: (
            <ul>
              <li>Ayrımcı veya kanuna aykırı ilan ve değerlendirme yapmak</li>
              <li>Gerçek olmayan ilanla kişisel veri toplamak, istenmeyen toplu e-posta göndermek</li>
              <li>Başka hesapların verilerine erişmeye çalışmak, sistemi aksatmak veya sınırları aşmak</li>
            </ul>
          ),
        },
        { title: "Sorumluluk", body: <p>Hizmetin kesintisiz veya hatasız çalışacağı garanti edilmez. Önemli kayıtlarınızın bir kopyasını kendiniz de saklayın. Bu madde, kanunen sınırlandırılamayan sorumlulukları ve tüketici haklarını etkilemez.</p> },
        { title: "Hesabın kapatılması", body: <p>Hesabınızın silinmesini istediğiniz zaman <LegalEmail /> adresinden isteyebilirsiniz. Bu koşullara aykırı kullanılan hesaplar askıya alınabilir veya kapatılabilir.</p> },
        { title: "Değişiklikler ve uygulanacak hukuk", body: <p>Koşullar değişirse sayfanın başındaki tarih güncellenir. Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır.</p> },
      ]}
    />
  );
}
