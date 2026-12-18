<?php


namespace App\Controllers;

use App\Core\Response;

class CartController
{
    public function index(): void
    {
        Response::json(['data' => $_SESSION['cart'] ?? []]);
    }

    public function upsert(): void
    {
        $body = json_decode(file_get_contents('php://input'), true) ?: [];
        $items = is_array($body['items'] ?? null) ? $body['items'] : [];
        $sanitized = [];
        foreach ($items as $item) {
            $productId = (int) ($item['product_id'] ?? 0);
            $quantity = (int) ($item['quantity'] ?? 0);
            if ($productId <= 0 || $quantity <= 0) {
                continue;
            }
            $sanitized[] = [
                'product_id' => $productId,
                'name' => (string) ($item['name'] ?? ''),
                'name_ar' => (string) ($item['name_ar'] ?? ''),
                'image_url' => (string) ($item['image_url'] ?? ''),
                'price' => (float) ($item['price'] ?? 0),
                'quantity' => $quantity,
                'stock_quantity' => (int) ($item['stock_quantity'] ?? 0),
            ];
        }
        $_SESSION['cart'] = $sanitized;
        Response::json(['message' => 'Cart saved', 'data' => $_SESSION['cart']]);
    }
}

