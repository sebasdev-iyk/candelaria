<?php
/**
 * Puente al backend. NO es el backend: el código real está en el repo microservisiosPHP.
 *
 * El sitio está en candelaria.mipuno.pe y el backend en www.mipuno.pe (httpdocs/microservisiosPHP), en el
 * mismo servidor. Las páginas llaman a /microservisiosPHP/<módulo>/api/... en su propio dominio y este
 * archivo ejecuta el index.php del módulo. Al ser el mismo dominio no hace falta CORS y la cookie de sesión funciona.
 */

function puente_error($status, $code, $mensaje)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => $mensaje, 'code' => $code], JSON_UNESCAPED_UNICODE);
    exit;
}

$puenteRuta = (string) parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/', PHP_URL_PATH);

// Solo /microservisiosPHP/<módulo>/api/...; comun/ es código interno del backend
if (!preg_match('#^/microservisiosPHP/([a-z_]+)/api/#', $puenteRuta, $puenteM) || $puenteM[1] === 'comun') {
    puente_error(404, 'not_found', 'Ruta no encontrada.');
}
if (PHP_VERSION_ID < 80100) {
    error_log('[puente] PHP ' . PHP_VERSION . ': el backend necesita 8.1 o superior');
    puente_error(500, 'php_version', 'El servidor necesita PHP 8.1 o superior.');
}

// La carpeta httpdocs está al lado de la carpeta del subdominio
$puenteModulo = dirname(__DIR__, 2) . '/httpdocs/microservisiosPHP/' . $puenteM[1];
if (!is_file($puenteModulo . '/index.php')) {
    error_log('[puente] no se puede leer ' . $puenteModulo . '/index.php (no existe u open_basedir)');
    puente_error(502, 'backend_not_found', 'No se encontró el servicio.');
}

chdir($puenteModulo);
require $puenteModulo . '/index.php';
