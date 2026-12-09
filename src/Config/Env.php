<?php

namespace Config;

/**
 * Lee el archivo .env de la raíz del repo (CLAVE=valor, admite comillas y # comentarios).
 * Las variables de entorno reales del servidor tienen prioridad.
 * El .env NO se sube a git: en el servidor se crea a mano (ver .env.example).
 */
class Env
{
    private static ?array $vars = null;

    public static function get(string $key, ?string $default = null): ?string
    {
        $real = getenv($key);
        if ($real !== false && $real !== '') {
            return $real;
        }
        if (self::$vars === null) {
            self::$vars = self::load(dirname(__DIR__, 2) . '/.env');
        }
        $value = self::$vars[$key] ?? null;
        return ($value === null || $value === '') ? $default : $value;
    }

    private static function load(string $file): array
    {
        $vars = [];
        if (!is_readable($file)) {
            error_log('[Env] No se encontró ' . $file . ' (copia .env.example a .env)');
            return $vars;
        }
        foreach (file($file, FILE_IGNORE_NEW_LINES) as $line) {
            $line = trim($line);
            if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
                continue;
            }
            [$key, $value] = array_map('trim', explode('=', $line, 2));
            if ($value !== '' && ($value[0] === '"' || $value[0] === "'")) {
                $end = strpos($value, $value[0], 1);
                $value = $end === false ? substr($value, 1) : substr($value, 1, $end - 1);
            } else {
                $value = trim((string) preg_replace('/(^|\s+)#.*$/', '', $value));
            }
            $vars[$key] = $value;
        }
        return $vars;
    }
}
