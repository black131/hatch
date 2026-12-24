<?php
/** Sitedeki "Kariyer" bağlantısı: ziyaretçiyi İk-Mete'deki kariyer sayfasına götürür. */
declare(strict_types=1);

const HEDEF = '__KARIYER_ADRESI__';

// Başvurunun nereden geldiği (?kaynak=linkedin gibi) korunur, başka hiçbir şey aktarılmaz.
$kaynak = $_GET['kaynak'] ?? '';
$ek = is_string($kaynak) && preg_match('~^[a-z.]{2,20}$~D', $kaynak) ? '?kaynak=' . $kaynak : '';
header('Cache-Control: no-store');
header('Location: ' . HEDEF . $ek, true, 302);
