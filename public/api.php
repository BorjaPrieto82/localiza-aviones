<?php
/**
 * Proxy para adsb.lol (que no envía CORS) con caché corta en disco.
 * Rutas admitidas:
 *   api.php?lat=43.36&lon=-5.84&dist=50   -> aviones alrededor de un punto (NM)
 *   api.php?callsign=RYR89G8              -> buscar por callsign
 *   api.php?reg=EC-NIK                    -> buscar por matrícula
 *   api.php?hex=3c0ca7                    -> buscar por hex ICAO
 */

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=15');

$BASE = 'https://api.adsb.lol/v2/';
$url = null;

if (isset($_GET['lat'], $_GET['lon'], $_GET['dist'])) {
    $lat = round((float) $_GET['lat'], 5);
    $lon = round((float) $_GET['lon'], 5);
    $dist = (int) $_GET['dist'];
    if ($dist < 1) { $dist = 1; }
    if ($dist > 250) { $dist = 250; }
    $url = $BASE . 'lat/' . $lat . '/lon/' . $lon . '/dist/' . $dist;
} elseif (isset($_GET['callsign'])) {
    $cs = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['callsign']));
    if ($cs !== '') { $url = $BASE . 'callsign/' . $cs; }
} elseif (isset($_GET['reg'])) {
    $reg = strtoupper(preg_replace('/[^A-Za-z0-9\-]/', '', $_GET['reg']));
    if ($reg !== '') { $url = $BASE . 'registration/' . $reg; }
} elseif (isset($_GET['hex'])) {
    $hex = strtolower(preg_replace('/[^A-Fa-f0-9]/', '', $_GET['hex']));
    if ($hex !== '') { $url = $BASE . 'hex/' . $hex; }
}

if ($url === null) {
    http_response_code(400);
    echo '{"error":"parametros"}';
    exit;
}

// Caché en disco ~15 s por URL: así varias visitas o refrescos seguidos no
// gastan una petición cada uno (el límite de adsb.lol es por IP del servidor).
$cacheFile = sys_get_temp_dir() . '/adsb_' . md5($url) . '.json';
if (is_file($cacheFile) && (time() - filemtime($cacheFile) < 15)) {
    echo file_get_contents($cacheFile);
    exit;
}

function pedir_upstream($url) {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_USERAGENT => 'localiza-aviones/1.0 (borja-prieto.com)',
        ));
        $out = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($out !== false && $code >= 200 && $code < 300) { return $out; }
        return false;
    }
    $ctx = stream_context_create(array('http' => array(
        'method' => 'GET',
        'timeout' => 8,
        'header' => "User-Agent: localiza-aviones/1.0 (borja-prieto.com)\r\n",
    )));
    return @file_get_contents($url, false, $ctx);
}

$resp = pedir_upstream($url);

if ($resp === false) {
    // Si el servicio falla, sirve la última caché aunque esté algo vieja.
    if (is_file($cacheFile)) {
        echo file_get_contents($cacheFile);
        exit;
    }
    http_response_code(502);
    echo '{"error":"upstream"}';
    exit;
}

@file_put_contents($cacheFile, $resp);
echo $resp;
