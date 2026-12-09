<?php

namespace Config;

use PDO;
use PDOException;

require_once __DIR__ . '/Env.php';

class Database
{
    public function connect($db_name)
    {
        try {
            $dsn = 'mysql:host=' . Env::get('DB_HOST', '127.0.0.1')
                . ';port=' . Env::get('DB_PORT', '3306')
                . ';dbname=' . $db_name . ';charset=utf8mb4';
            $conn = new PDO($dsn, Env::get('DB_USER', ''), Env::get('DB_PASS', ''));
            $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            return $conn;
        } catch (PDOException $e) {
            // Solo al log del servidor: el detalle no se muestra al visitante.
            error_log('[Database] ' . $e->getMessage());
            return null;
        }
    }
}
