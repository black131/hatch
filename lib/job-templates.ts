/**
 * Ready-made roles for occupational health and safety firms (OSGB / İSG). They
 * only pre-fill the new-role form. Lines that start with "Zorunlu:" are treated
 * as hard requirements by the AI (see SYSTEM in lib/ai/screen.ts).
 */
export interface JobTemplate {
  key: string;
  title: string;
  dept: string;
  description: string;
  requirements: string;
}

const expert = (letter: "A" | "B" | "C", certificate: string, hazard: string, years: string): JobTemplate => ({
  key: `isg-${letter.toLowerCase()}`,
  title: `İş Güvenliği Uzmanı (${letter} Sınıfı)`,
  dept: "İSG Hizmetleri",
  description: `Hizmet verdiğimiz ${hazard} işyerlerinde iş güvenliği uzmanı olarak görev alacak bir ekip arkadaşı arıyoruz.\n\nSorumluluklar:\n- Düzenli işyeri ziyaretleri ve saha gözetimi\n- Risk değerlendirmesi ve acil durum planı çalışmaları\n- Çalışanlara iş sağlığı ve güvenliği eğitimleri verilmesi\n- Tespit, öneri ve ziyaret kayıtlarının tutulması`,
  requirements: `Zorunlu: ${certificate}\n${years}\nRisk değerlendirmesi ve acil durum planı hazırlama deneyimi\nÇalışanlara İSG eğitimi verme deneyimi\nRaporlama ve MS Office bilgisi\nB sınıfı sürücü belgesi, saha ziyaretlerine uygunluk`,
});

export const JOB_TEMPLATES: JobTemplate[] = [
  expert("A", "A sınıfı iş güvenliği uzmanlığı belgesi", "çok tehlikeli sınıftaki", "En az 5 yıl saha deneyimi; inşaat, metal veya kimya gibi çok tehlikeli işyerlerinde çalışmış olmak"),
  expert("B", "B veya A sınıfı iş güvenliği uzmanlığı belgesi", "tehlikeli sınıftaki", "En az 3 yıl iş güvenliği uzmanlığı deneyimi"),
  expert("C", "C, B veya A sınıfı iş güvenliği uzmanlığı belgesi", "az tehlikeli sınıftaki", "Tercihen OSGB deneyimi; yeni belge alanlar da başvurabilir"),
  {
    key: "isg-hekim",
    title: "İşyeri Hekimi",
    dept: "Sağlık Hizmetleri",
    description:
      "Hizmet verdiğimiz işyerlerinde işyeri hekimi olarak görev alacak bir hekim arıyoruz.\n\nSorumluluklar:\n- İşe giriş ve periyodik muayeneler\n- Çalışanların sağlık gözetimi ve kayıtların tutulması\n- İş güvenliği uzmanıyla birlikte saha ve kurul çalışmaları",
    requirements: "Zorunlu: işyeri hekimliği belgesi\nZorunlu: tıp fakültesi mezuniyeti\nİşe giriş ve periyodik muayene deneyimi\nTercihen OSGB veya sanayi işyeri deneyimi\nSağlık kayıtlarını düzenli tutma ve raporlama",
  },
  {
    key: "isg-dsp",
    title: "Diğer Sağlık Personeli",
    dept: "Sağlık Hizmetleri",
    description:
      "İşyeri hekimiyle birlikte çalışacak diğer sağlık personeli arıyoruz.\n\nSorumluluklar:\n- Muayene öncesi hazırlık ve sağlık kayıtlarının tutulması\n- İlk yardım ve acil müdahalede destek\n- Sağlık eğitimlerine ve saha çalışmalarına katılım",
    requirements: "Zorunlu: diğer sağlık personeli belgesi\nHemşirelik, acil tıp teknikerliği veya benzeri sağlık eğitimi\nTercihen OSGB veya işyeri sağlık birimi deneyimi\nSağlık kayıtlarını düzenli tutma\nİlk yardım bilgisi",
  },
];
