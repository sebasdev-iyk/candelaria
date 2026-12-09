<?php
// Log de depuración: va al log de errores de PHP del servidor (Plesk › Logs),
// nunca a un archivo dentro de la carpeta pública.
if (!function_exists('custom_log')) {
    function custom_log($message)
    {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '-';
        $uri = $_SERVER['REQUEST_URI'] ?? '-';
        error_log("[SITE] [$ip] $uri - " . (is_string($message) ? $message : json_encode($message)));
    }
}
