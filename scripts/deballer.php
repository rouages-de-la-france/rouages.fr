<?php
/**
 * Déballe sur le serveur l'archive d'un lot de pages (`scripts/livrer-archive.sh`).
 *
 * Ce fichier ne reste pas en ligne : il est déposé, avec l'archive, dans un
 * dossier au nom aléatoire, et effacé avec lui à la fin de la livraison. Il
 * n'accepte que l'archive dont l'empreinte est écrite ici, avec un jeton qui
 * ne sert qu'une fois, jusqu'à une heure limite. Rien de ce que dit la requête
 * n'entre dans un chemin.
 */
declare(strict_types=1);
const EMPREINTE = '@EMPREINTE@'; // sha256 de lot.zip
const JETON = '@JETON@'; // sha256 du jeton
const LIMITE = 0; // @LIMITE@
const SECONDES = 20; // au-delà, on rend la main : Cloudflare coupe une requête à cent secondes

header('Content-Type: application/json');
header('Cache-Control: no-store');
function finir(int $code, array $dit): never
{
    http_response_code($code);
    echo json_encode($dit), "\n";
    exit;
}

$jeton = $_SERVER['HTTP_X_LIVRAISON'] ?? '';
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || time() > LIMITE || !hash_equals(JETON, hash('sha256', $jeton))) {
    finir(404, ['erreur' => 'rien ici']);
}
$archive = __DIR__ . '/lot.zip';
if (!class_exists('ZipArchive')) finir(500, ['erreur' => 'ZipArchive absent']);
if (!is_file($archive) || !hash_equals(EMPREINTE, hash_file('sha256', $archive))) finir(500, ['erreur' => 'archive incomplète']);
$zip = new ZipArchive();
if ($zip->open($archive, ZipArchive::RDONLY) !== true) finir(500, ['erreur' => 'archive illisible']);

$racine = dirname(__DIR__);
// Le marqueur de ce site : sans lui, le dossier du dessus n'est pas le bon.
if (!is_file("$racine/.rouages")) finir(500, ['erreur' => 'marqueur absent']);
$total = $zip->numFiles;
$i = max(0, (int) ($_GET['depuis'] ?? 0));
$fin = microtime(true) + SECONDES;
for (; $i < $total && microtime(true) < $fin; $i++) {
    $s = $zip->statIndex($i);
    $nom = $s['name'];
    if (str_ends_with($nom, '/')) continue;
    if ($nom === '' || $nom[0] === '/' || str_contains($nom, "\0") || str_contains($nom, '\\') || in_array('..', explode('/', $nom), true)) finir(500, ['erreur' => 'chemin refusé']);
    $cible = "$racine/$nom";
    $dossier = dirname($cible);
    if (!is_dir($dossier) && !mkdir($dossier, 0755, true) && !is_dir($dossier)) finir(500, ['erreur' => "dossier : $nom"]);
    // Sous un nom temporaire puis renommé : personne ne lit une page à moitié écrite.
    $contenu = $zip->getFromIndex($i);
    $provisoire = "$dossier/.livraison-" . substr(EMPREINTE, 0, 12) . "-$i";
    if ($contenu === false || strlen($contenu) !== $s['size'] || crc32($contenu) !== ($s['crc'] & 0xffffffff)
        || file_put_contents($provisoire, $contenu) !== $s['size'] || !chmod($provisoire, 0644) || !rename($provisoire, $cible)) {
        @unlink($provisoire);
        finir(500, ['erreur' => "écriture : $nom"]);
    }
}
finir(200, ['suivant' => $i, 'total' => $total]);
