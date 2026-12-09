<?php
/**
 * Sesión del usuario en el sitio (servicio propio microservisiosPHP/auth, sin Supabase).
 *
 * El servicio de autenticación deja la cookie "cdl_session" (HttpOnly) para todo el dominio.
 * Aquí solo se LEE esa sesión de la base de datos con el cliente del servicio:
 *
 *   require_once __DIR__ . '/../includes/auth-middleware.php';
 *   $user = optionalAuth();   // array o null
 *   $user = requireAuth();    // responde 401 JSON y termina si no hay sesión
 *
 * El usuario devuelto tiene: id (UUID), email, name, picture, email_verified, role.
 */

// candelaria y microservisiosPHP están uno al lado del otro (en local y en httpdocs de Plesk)
define('AUTH_CLIENT_FILE', __DIR__ . '/../../microservisiosPHP/auth/client/AuthClient.php');

/** Usuario con sesión iniciada, o null. Se consulta una sola vez por petición. */
function authUser(): ?array
{
    static $loaded = false;
    static $user = null;
    if ($loaded) {
        return $user;
    }
    $loaded = true;

    if (empty($_COOKIE['cdl_session'])) {
        return null; // sin cookie no hace falta ir a la base
    }
    if (!is_file(AUTH_CLIENT_FILE)) {
        error_log('[auth] No se encontró ' . AUTH_CLIENT_FILE);
        return null;
    }
    require_once AUTH_CLIENT_FILE;

    // Algunas páginas (tienda, noticias) ya cargan Config\Database desde candelaria-admin
    // (es la misma clase): se carga la de candelaria solo si aún no existe ninguna.
    if (!class_exists('Config\\Database', false)) {
        require_once __DIR__ . '/../src/Config/Database.php';
    }

    try {
        ob_start(); // Database::connect() imprime el error de conexión: que no ensucie la respuesta
        $pdo = (new \Config\Database())->connect('mipuno_candelaria');
        ob_end_clean();
        if (!$pdo) {
            return null;
        }
        $user = (new CandelariaAuthClient($pdo))->user();
    } catch (\Throwable $e) {
        error_log('[auth] ' . $e->getMessage());
        $user = null;
    }
    return $user;
}

/** Devuelve el usuario o responde 401 (JSON) y termina. */
function requireAuth(): array
{
    $user = authUser();
    if ($user === null) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success'      => false,
            'message'      => 'Inicia sesión para continuar.',
            'requiresAuth' => true,
        ]);
        exit();
    }
    return $user;
}

/** Devuelve el usuario o null. */
function optionalAuth(): ?array
{
    return authUser();
}

function isAuthenticated(): bool
{
    return authUser() !== null;
}
