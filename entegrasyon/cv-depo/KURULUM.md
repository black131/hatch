# Kurulum (şirketin web sunucusu)

Kariyer sayfasından gelen başvurular, aday kayıtları ve CV'ler bu sunucuda, şifreli durur.
Gerekenler: PHP 8.1 veya üstü, `openssl` eklentisi, HTTPS. Veritabanı gerekmez, mevcut sayfalar değişmez.

Başlamadan önce sitenin yedeğini alın.

1. `cv-depo` ve `kariyer` klasörlerini sitenin web klasörüne kopyalayın: `…/public_html/cv-depo/`, `…/public_html/kariyer/`. Gizli dosyaları da (`.htaccess`, `.user.ini`) alın. `kariyer` adında bir sayfa varsa üzerine yazmayın, bize haber verin.
2. `ikmete-cv` klasörünü web klasörünün **bir üstüne** kopyalayın: `…/ikmete-cv/`. Tarayıcıdan açılmamalı. Klasör izni 700, `ayar.php` izni 600 olsun, sahibi sitenin PHP kullanıcısı olsun.
3. `https://SITE/cv-depo/` adresini açın. `{"hata":"imza"}` yazısı kurulumun doğru olduğunu gösterir.
   - `ayar_yok`: `ikmete-cv` yanlış yerde ya da `open_basedir` izin vermiyor.
   - `depo_yok`: `ikmete-cv/depo` klasörü eksik.
   - `depo_web_altinda`: klasör web'den açılabilecek yerde, bir üste taşıyın.
4. Güvenlik duvarı (ModSecurity vb.) `/cv-depo/` için `POST` ve `OPTIONS` isteklerine ve 10 MB'a kadar gövdeye izin vermeli.
5. Menüye `/kariyer/` adresine giden **Kariyer** düğmesini en son, onay geldikten sonra ekleyin.

**Yedek:** `ikmete-cv/depo` klasörünü her gün yedekleyin: aday kayıtlarının başka kopyası yoktur. `ayar.php` içindeki şifreleme anahtarını yedekten ayrı bir yerde saklayın: anahtar kaybolursa kayıtlar açılamaz, yedekle birlikte çalınırsa şifrenin anlamı kalmaz.

**Kaldırma:** Üç klasörü silmek yeterli. `depo` silinirse bütün aday kayıtları ve CV'ler gider.
