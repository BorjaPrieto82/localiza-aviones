<?php
/**
 * Proxy para adsb.lol (posiciones en vivo) y adsbdb.com (ruta y datos del
 * avión), que no envían CORS a cualquier origen. Con caché en disco.
 * Rutas admitidas:
 *   api.php?lat=43.36&lon=-5.84&dist=50   -> aviones alrededor de un punto (NM)
 *   api.php?callsign=RYR89G8              -> buscar por callsign
 *   api.php?reg=EC-NIK                    -> buscar por matrícula
 *   api.php?hex=3c0ca7                    -> buscar por hex ICAO
 *   api.php?route=RYR89G8                 -> compañía + salida/destino (adsbdb)
 *   api.php?aircraft=EC-NIK               -> modelo, dueño y foto (adsbdb)
 *   api.php?hexroute=TOM3WN               -> ruta por callsign (hexdb, 2.ª fuente)
 *   api.php?hexairport=EGSH               -> aeropuerto por ICAO (hexdb)
 *   api.php?trace=4082cc                  -> traza real (posiciones recorridas)
 */

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');

$LIVE = 'https://api.adsb.lol/v2/';
$DB = 'https://api.adsbdb.com/v0/';
$HEX = 'https://hexdb.io/api/v1/';
// Traza real del vuelo en curso. adsb.lol/data bloquea las IP de hosting
// (403), así que usamos OpenSky, que devuelve el trayecto desde el despegue.
$TRACE = 'https://opensky-network.org/api/tracks/all?time=0&icao24=';
$url = null;
$ttl = 15; // posiciones en vivo: caché corta

if (isset($_GET['lat'], $_GET['lon'], $_GET['dist'])) {
    $lat = round((float) $_GET['lat'], 5);
    $lon = round((float) $_GET['lon'], 5);
    $dist = (int) $_GET['dist'];
    if ($dist < 1) { $dist = 1; }
    if ($dist > 250) { $dist = 250; }
    $url = $LIVE . 'lat/' . $lat . '/lon/' . $lon . '/dist/' . $dist;
} elseif (isset($_GET['callsign'])) {
    $cs = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['callsign']));
    if ($cs !== '') { $url = $LIVE . 'callsign/' . $cs; }
} elseif (isset($_GET['reg'])) {
    $reg = strtoupper(preg_replace('/[^A-Za-z0-9\-]/', '', $_GET['reg']));
    if ($reg !== '') { $url = $LIVE . 'registration/' . $reg; }
} elseif (isset($_GET['hex'])) {
    $hex = strtolower(preg_replace('/[^A-Fa-f0-9]/', '', $_GET['hex']));
    if ($hex !== '') { $url = $LIVE . 'hex/' . $hex; }
} elseif (isset($_GET['route'])) {
    $cs = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['route']));
    if ($cs !== '') { $url = $DB . 'callsign/' . $cs; $ttl = 21600; }
} elseif (isset($_GET['aircraft'])) {
    $ac = strtoupper(preg_replace('/[^A-Za-z0-9\-]/', '', $_GET['aircraft']));
    if ($ac !== '') { $url = $DB . 'aircraft/' . $ac; $ttl = 21600; }
} elseif (isset($_GET['hexroute'])) {
    $cs = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['hexroute']));
    if ($cs !== '') { $url = $HEX . 'route/icao/' . $cs; $ttl = 21600; }
} elseif (isset($_GET['hexairport'])) {
    $ic = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['hexairport']));
    if ($ic !== '') { $url = $HEX . 'airport/icao/' . $ic; $ttl = 604800; }
} elseif (isset($_GET['trace'])) {
    $hx = strtolower(preg_replace('/[^a-f0-9]/', '', $_GET['trace']));
    if (strlen($hx) >= 6) {
        $url = $TRACE . $hx;
        $ttl = 30; // la traza crece con el vuelo: caché corta
    }
}

if ($url === null) {
    http_response_code(400);
    echo '{"error":"parametros"}';
    exit;
}

header('Cache-Control: public, max-age=' . $ttl);

// Caché en disco por URL: evita gastar peticiones en refrescos o visitas
// seguidas (el límite de adsb.lol es por IP del servidor).
$cacheFile = sys_get_temp_dir() . '/adsb_' . md5($url) . '.json';
if (is_file($cacheFile) && (time() - filemtime($cacheFile) < $ttl)) {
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
            // La traza de adsb.lol llega en gzip: que curl la descomprima.
            CURLOPT_ENCODING => '',
        ));
        $out = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        // adsbdb usa 404 con cuerpo JSON para "no encontrado": vale igual.
        if ($out !== false && (($code >= 200 && $code < 300) || $code == 404)) {
            return $out;
        }
        return false;
    }
    $ctx = stream_context_create(array('http' => array(
        'method' => 'GET',
        'timeout' => 8,
        'ignore_errors' => true,
        'header' => "User-Agent: localiza-aviones/1.0 (borja-prieto.com)\r\n",
    )));
    return @file_get_contents($url, false, $ctx);
}

$resp = pedir_upstream($url);

if ($resp === false) {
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
