<?php


namespace App\Controllers;

use App\Core\Response;
use App\Models\Product;

class ProductController
{
    public function index(): void
    {
        $filters = [
            'search' => $_GET['search'] ?? '',
            'min_price' => $_GET['min_price'] ?? 0,
            'max_price' => $_GET['max_price'] ?? 99999,
            'category_id' => $_GET['category_id'] ?? '',
            'subcategory' => $_GET['subcategory'] ?? '',
            'sort' => $_GET['sort'] ?? 'newest',
        ];
        Response::json(['data' => Product::all($filters)]);
    }

    public function suggest(): void
    {
        $q = isset($_GET['q']) ? (string) $_GET['q'] : '';
        Response::json(['data' => Product::suggest($q)]);
    }

    public function show(int $id): void
    {
        $product = Product::find($id);
        if (!$product) {
            Response::json(['message' => 'Product not found'], 404);
        }
        Response::json(['data' => $product]);
    }
}

