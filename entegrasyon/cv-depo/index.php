<?php
/**
 * İk-Mete aday deposu — şirketin kendi sunucusunda çalışır.
 *
 * CV dosyaları, aday bilgileri ve mülakat kayıtları yalnızca burada, web'den açılamayan bir klasörde ve şifreli durur.
 * Her istek İk-Mete'nin imzasını taşır ve kısa sürelidir; imzasız hiçbir şey okunamaz,
 * yazılamaz veya silinemez. Ayarlar web klasörünün dışındaki ikmete-cv/ayar.php dosyasındadır.
 */
declare(strict_types=1);

const EN_BUYUK = 10 * 1024 * 1024;
const YOL = '~^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/(?:inbox|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/[0-9a-f]{16}-\d{10,16}-d\.(pdf|docx)$~D';
const HESAP = '~^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$~D';
const TURLER = ['pdf' => 'application/pdf', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const IMZA = 'IKCV1';
const KAYIT_LISTESI = '~^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/(aday|mulakat)$~D';
const KAYIT = '~^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/(aday|mulakat)/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$~D';
const EN_BUYUK_KAYIT = 1024 * 1024;

ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, private');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

function yanit(int $kod, array $veri): never
{
    http_response_code($kod);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($veri);
    exit;
}

set_exception_handler(function (Throwable $e): void {
    error_log('[ikmete-cv] ' . $e->getMessage());
    yanit(500, ['hata' => 'sunucu']);
});

function deger(string $ad): string
{
    $v = $_GET[$ad] ?? '';
    return is_string($v) ? $v : '';
}

/* ── Ayarlar ─────────────────────────────────────────────────────────────── */
$kok = rtrim(str_replace('\\', '/', (string) realpath($_SERVER['DOCUMENT_ROOT'] ?? '')), '/');
$ayarYolu = getenv('IKMETE_CV_AYAR') ?: dirname($kok) . '/ikmete-cv/ayar.php';
if (!is_file($ayarYolu)) {
    yanit(503, ['hata' => 'ayar_yok']);
}
$ayar = require $ayarYolu;
$sifre = base64_decode((string) ($ayar['sifreleme_anahtari'] ?? ''), true);
$imzaAnahtari = (string) ($ayar['imza_anahtari'] ?? '');
if (strlen($imzaAnahtari) < 40 || $sifre === false || strlen($sifre) !== 32 || !extension_loaded('openssl')) {
    yanit(503, ['hata' => 'ayar_eksik']);
}
$depo = rtrim(str_replace('\\', '/', (string) realpath((string) ($ayar['depo'] ?? ''))), '/');
if ($depo === '' || !is_dir($depo)) {
    yanit(503, ['hata' => 'depo_yok']);
}
// Web'den ulaşılabilen bir klasöre asla CV yazma.
if ($kok === '' || str_starts_with($depo . '/', $kok . '/')) {
    yanit(503, ['hata' => 'depo_web_altinda']);
}

/* ── Tarayıcı izinleri: yalnızca İk-Mete'nin adresleri ───────────────────── */
$koken = $_SERVER['HTTP_ORIGIN'] ?? '';
header('Vary: Origin');
if ($koken !== '' && in_array($koken, (array) ($ayar['izinli_adresler'] ?? []), true)) {
    header('Access-Control-Allow-Origin: ' . $koken);
    header('Access-Control-Allow-Methods: POST');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 600');
}
$yontem = $_SERVER['REQUEST_METHOD'] ?? '';
if ($yontem === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* ── İmza ────────────────────────────────────────────────────────────────── */
$islem = deger('i');
$yol = deger('p');
$bitis = deger('e');
$ozet = deger('h'); // kayıt yazarken gövdenin özeti de imzalıdır
$beklenen = hash_hmac('sha256', "$islem\n$yol\n$bitis" . ($ozet === '' ? '' : "\n$ozet"), $imzaAnahtari);
if (!hash_equals($beklenen, deger('s'))) {
    yanit(403, ['hata' => 'imza']);
}
if (!ctype_digit($bitis) || (int) $bitis < time() || (int) $bitis > time() + 3600) {
    yanit(403, ['hata' => 'sure', 'saat' => time()]);
}
$YONTEMLER = ['yukle' => 'POST', 'sil' => 'POST', 'indir' => 'GET', 'var' => 'GET', 'liste' => 'GET', 'durum' => 'GET',
    'kayitlar' => 'GET', 'ozetler' => 'GET', 'kayit' => 'GET', 'kaydet' => 'POST', 'kayitsil' => 'POST'];
if (($YONTEMLER[$islem] ?? null) !== $yontem) {
    yanit(405, ['hata' => 'yontem']);
}

/** Kim ne yaptı: yalnızca kayıt numaraları, kişisel bilgi yok. */
function kaydet(string $depo, string $islem, string $yol): void
{
    @file_put_contents("$depo/islem-" . date('Y-m') . '.log', date('c') . " $islem $yol\n", FILE_APPEND | LOCK_EX);
}

function sifrele(string $veri, string $sifre, string $yer): string
{
    $iv = random_bytes(12);
    $etiket = '';
    // Yeri şifreye bağlı: dosyaların yeri değiştirilirse açılmaz.
    $gizli = openssl_encrypt($veri, 'aes-256-gcm', $sifre, OPENSSL_RAW_DATA, $iv, $etiket, $yer);
    if ($gizli === false) {
        throw new RuntimeException('sifrelenemedi');
    }
    return IMZA . $iv . $etiket . $gizli;
}

function coz(string $dosya, string $sifre, string $yer): string|false
{
    $b = (string) @file_get_contents($dosya);
    $n = strlen(IMZA);
    return str_starts_with($b, IMZA) ? openssl_decrypt(substr($b, $n + 28), 'aes-256-gcm', $sifre, OPENSSL_RAW_DATA, substr($b, $n, 12), substr($b, $n + 12, 16), $yer) : false;
}

/* ── Aday ve mülakat kayıtları: <hesap>/kayit/<tür>/<numara>.kayit ───────── */

/** Kayıt: ['surum' => int, 'veri' => array]. Dosya yoksa null, açılamıyorsa false. */
function kayitOku(string $depo, string $sifre, string $hesap, string $tur, string $no): array|false|null
{
    $dosya = "$depo/$hesap/kayit/$tur/$no.kayit";
    if (!is_file($dosya)) {
        return null;
    }
    $metin = coz($dosya, $sifre, "$hesap/$tur/$no");
    $k = $metin === false ? null : json_decode($metin, true);
    if (!is_array($k) || !is_int($k['surum'] ?? null) || !is_array($k['veri'] ?? null)) {
        clearstatcache(true, $dosya);
        if (!is_file($dosya)) {
            return null; // tam bu sırada silindi
        }
        error_log("[ikmete-cv] kayit acilamadi: $hesap/$tur/$no");
        return false;
    }
    return $k;
}

function kayitNumaralari(string $depo, string $hesap, string $tur): array
{
    return array_map(fn (string $d): string => basename($d, '.kayit'), glob("$depo/$hesap/kayit/$tur/*.kayit", GLOB_NOSORT) ?: []);
}

if ($islem === 'kayitlar' || $islem === 'ozetler') {
    if (!preg_match(KAYIT_LISTESI, $yol, $p)) {
        yanit(400, ['hata' => 'yol']);
    }
    [, $hesap, $tur] = $p;
    $kayitlar = [];
    $bozuk = 0;
    foreach (kayitNumaralari($depo, $hesap, $tur) as $no) {
        $k = kayitOku($depo, $sifre, $hesap, $tur, $no);
        if ($k === false) {
            $bozuk++;
        } elseif ($k !== null && $islem === 'kayitlar') {
            $kayitlar[] = $k;
        } elseif ($k !== null) {
            // Ad, telefon veya e-posta içermez; e-posta yalnızca anahtarlı iz olarak karşılaştırılır.
            $v = $k['veri'];
            $kayitlar[] = ['eposta_izi' => hash_hmac('sha256', "eposta\n" . (string) ($v['email'] ?? ''), $imzaAnahtari)]
                + array_intersect_key($v, array_flip(['id', 'job_id', 'stage', 'consent_at', 'updated_at', 'ai_status', 'resume_path']));
        }
    }
    if ($islem === 'kayitlar') {
        kaydet($depo, 'kayitlar', $yol);
    }
    yanit(200, ['kayitlar' => $kayitlar, 'bozuk' => $bozuk]);
}

if (in_array($islem, ['kayit', 'kaydet', 'kayitsil'], true)) {
    if (!preg_match(KAYIT, $yol, $p)) {
        yanit(400, ['hata' => 'yol']);
    }
    [, $hesap, $tur, $no] = $p;
    if ($islem === 'kayit') {
        $k = kayitOku($depo, $sifre, $hesap, $tur, $no);
        if ($k === false) {
            throw new RuntimeException('kayit acilamadi');
        }
        yanit(200, ['kayit' => $k]);
    }

    $klasor = "$depo/$hesap/kayit/$tur";
    if (!is_dir($klasor) && !mkdir($klasor, 0700, true) && !is_dir($klasor)) {
        throw new RuntimeException('klasor acilamadi');
    }
    // Aynı hesapta yazma ve silme sırayla yapılır.
    $kilit = fopen("$depo/$hesap/kayit/.kilit", 'c');
    if ($kilit === false || !flock($kilit, LOCK_EX)) {
        throw new RuntimeException('kilit alinamadi');
    }

    if ($islem === 'kayitsil') {
        if ($tur === 'aday') {
            foreach (kayitNumaralari($depo, $hesap, 'mulakat') as $m) {
                $k = kayitOku($depo, $sifre, $hesap, 'mulakat', $m);
                if ($k && ($k['veri']['candidate_id'] ?? null) === $no && !unlink("$depo/$hesap/kayit/mulakat/$m.kayit")) {
                    throw new RuntimeException('silinemedi');
                }
            }
        }
        if (is_file("$klasor/$no.kayit") && !unlink("$klasor/$no.kayit")) {
            throw new RuntimeException('silinemedi');
        }
        kaydet($depo, 'kayitsil', $yol);
        yanit(200, ['tamam' => true]);
    }

    $govde = (string) file_get_contents('php://input', false, null, 0, EN_BUYUK_KAYIT + 1);
    if (strlen($govde) > EN_BUYUK_KAYIT) {
        yanit(413, ['hata' => 'buyuk']);
    }
    if ($ozet === '' || !hash_equals($ozet, hash('sha256', $govde))) {
        yanit(403, ['hata' => 'imza']);
    }
    $yeni = json_decode($govde, true);
    if (!is_array($yeni) || !is_array($yeni['veri'] ?? null) || ($yeni['veri']['id'] ?? null) !== $no) {
        yanit(400, ['hata' => 'govde']);
    }
    // Yazan, en son okuduğu sürümü söyler: arada başkası değiştirdiyse üzerine yazılmaz.
    $eski = kayitOku($depo, $sifre, $hesap, $tur, $no);
    if ($eski === false || ($eski['surum'] ?? null) !== ($yeni['surum'] ?? null)) {
        yanit(409, ['hata' => 'surum']);
    }
    // JSON'daki {} ve [] ayrımı korunsun diye veri olduğu gibi saklanır.
    $metin = '{"surum":' . (($eski['surum'] ?? 0) + 1) . ',"veri":' . json_encode(json_decode($govde)->veri, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR) . '}';
    $icerik = sifrele($metin, $sifre, "$hesap/$tur/$no");
    $gecici = "$klasor/$no." . bin2hex(random_bytes(6)) . '.yeni';
    // Önce yanına yaz, sonra yerine koy: elektrik kesilse bile eski kayıt bozulmaz.
    if (file_put_contents($gecici, $icerik) !== strlen($icerik) || !@chmod($gecici, 0600) || !rename($gecici, "$klasor/$no.kayit")) {
        @unlink($gecici);
        throw new RuntimeException('yazilamadi');
    }
    kaydet($depo, 'kaydet', $yol);
    yanit(200, ['tamam' => true]);
}

/* ── Hesap ve sunucu işlemleri ───────────────────────────────────────────── */
if ($islem === 'durum') {
    yanit(200, [
        'tamam' => true,
        'surum' => 2,
        'saat' => time(),
        'php' => PHP_VERSION,
        'post_max_size' => ini_get('post_max_size'),
        'memory_limit' => ini_get('memory_limit'),
        'yazilabilir' => is_writable($depo),
        'bos_alan_mb' => (int) ((@disk_free_space($depo) ?: 0) / 1048576),
        'https' => ($_SERVER['HTTPS'] ?? '') !== '' && ($_SERVER['HTTPS'] ?? '') !== 'off',
    ]);
}
if ($islem === 'liste') {
    if ($yol !== '' && !preg_match(HESAP, $yol)) {
        yanit(400, ['hata' => 'yol']);
    }
    $dosyalar = [];
    foreach (glob("$depo/" . ($yol === '' ? '*' : $yol) . '/*/*.cv', GLOB_NOSORT) ?: [] as $d) {
        $dosyalar[] = ['yol' => substr(substr(str_replace('\\', '/', $d), strlen($depo) + 1), 0, -3), 'saat' => filemtime($d)];
    }
    yanit(200, ['dosyalar' => $dosyalar]);
}

/* ── Dosya işlemleri ─────────────────────────────────────────────────────── */
if (!preg_match(YOL, $yol, $parca)) {
    yanit(400, ['hata' => 'yol']);
}
$uzanti = $parca[1];
$dosya = "$depo/$yol.cv";

if ($islem === 'var') {
    yanit(200, ['var' => is_file($dosya), 'boyut' => is_file($dosya) ? max(0, filesize($dosya) - strlen(IMZA) - 28) : 0]);
}

if ($islem === 'sil') {
    if (is_file($dosya) && !unlink($dosya)) {
        throw new RuntimeException('silinemedi');
    }
    @rmdir(dirname($dosya));
    @rmdir(dirname($dosya, 2));
    kaydet($depo, 'sil', $yol);
    yanit(200, ['tamam' => true]);
}

if ($islem === 'yukle') {
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > EN_BUYUK) {
        yanit(413, ['hata' => 'buyuk']);
    }
    $veri = file_get_contents('php://input', false, null, 0, EN_BUYUK + 1);
    if ($veri === false || $veri === '') {
        yanit(400, ['hata' => 'bos']);
    }
    if (strlen($veri) > EN_BUYUK) {
        yanit(413, ['hata' => 'buyuk']);
    }
    // Uzantıya güvenme: dosya gerçekten PDF ya da DOCX (zip) gibi başlamalı.
    $gercek = $uzanti === 'pdf' ? str_contains(substr($veri, 0, 1024), '%PDF') : str_starts_with($veri, "PK\x03\x04");
    if (!$gercek) {
        yanit(415, ['hata' => 'tur']);
    }
    $klasor = dirname($dosya);
    if (!is_dir($klasor) && !mkdir($klasor, 0700, true) && !is_dir($klasor)) {
        throw new RuntimeException('klasor acilamadi');
    }
    $icerik = sifrele($veri, $sifre, $yol);
    $f = @fopen($dosya, 'x'); // bağlantı bir kez kullanılır, var olan CV'nin üzerine yazılmaz
    if ($f === false) {
        yanit(409, ['hata' => 'zaten_var']);
    }
    $yazilan = fwrite($f, $icerik);
    if (!fclose($f) || $yazilan !== strlen($icerik)) {
        @unlink($dosya);
        throw new RuntimeException('yazilamadi');
    }
    @chmod($dosya, 0600);
    kaydet($depo, 'yukle', $yol);
    yanit(200, ['tamam' => true]);
}

// indir
if (!is_file($dosya)) {
    yanit(404, ['hata' => 'yok']);
}
$veri = coz($dosya, $sifre, $yol);
if ($veri === false) {
    throw new RuntimeException('dosya acilamadi: ' . $yol);
}
kaydet($depo, 'indir', $yol);
header('Content-Type: ' . TURLER[$uzanti]);
header('Content-Disposition: attachment; filename="CV-' . substr(basename($yol), 0, 8) . '.' . $uzanti . '"');
header('Content-Length: ' . strlen($veri));
echo $veri;
