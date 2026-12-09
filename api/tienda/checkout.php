<?php
/**
 * Checkout API
 * Handles order creation from the Store Cart.
 */
header('Content-Type: application/json');
require_once __DIR__ . '/../../src/Config/Database.php';

use Config\Database;

// 1. Validate Request Method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

// 2. Sesión obligatoria (cookie del servicio de autenticación); responde 401 si no hay
require_once __DIR__ . '/../../includes/auth-middleware.php';
$userId = requireAuth()['id'];

// 3. Datos del pedido
$input = json_decode(file_get_contents('php://input'), true) ?: [];

// 4. Validate Cart Data
$items = $input['items'] ?? [];
$total = $input['total'] ?? 0;
$contact = $input['contact'] ?? []; // Address, Phone

if (empty($items) || $total <= 0) {
    echo json_encode(['success' => false, 'message' => 'Cart is empty or invalid']);
    exit;
}

try {
    // 5. Connect DB
    $database = new Database();
    $db = $database->connect('mipuno_candelaria');

    // 6. Insert Order
    $query = "INSERT INTO tienda_pedidos (usuario_id, total, estado, metodo_pago, datos_contacto, items_json) 
              VALUES (:uid, :total, 'pendiente', 'yape_plin', :contact, :items)";

    $stmt = $db->prepare($query);
    $stmt->execute([
        ':uid' => $userId,
        ':total' => $total,
        ':contact' => json_encode($contact),
        ':items' => json_encode($items)
    ]);

    $orderId = $db->lastInsertId();

    // 7. Success Response
    echo json_encode([
        'success' => true,
        'message' => 'Order created successfully',
        'order_id' => $orderId
    ]);

} catch (Exception $e) {
    error_log("Checkout Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server Error: ' . $e->getMessage()]);
}
?>