<?php

namespace App\Models;

use App\Core\Database;

class Product
{
    /**
     * @param array<string, mixed> $filters
     * @return array<int, array<string, mixed>>
     */
    public static function all(array $filters): array
    {
        try {
            $pdo = Database::connection();
            $sql = 'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE 1=1';
            $params = [];

            if (!empty($filters['search'])) {
                $term = '%' . $filters['search'] . '%';
                $sql .= ' AND (p.name LIKE :s1 OR p.name_ar LIKE :s2 OR p.description LIKE :s3 OR p.description_ar LIKE :s4)';
                $params['s1'] = $term;
                $params['s2'] = $term;
                $params['s3'] = $term;
                $params['s4'] = $term;
            }

            if (!empty($filters['category_id'])) {
                $sql .= ' AND p.category_id = :category_id';
                $params['category_id'] = $filters['category_id'];
            }

            if (!empty($filters['subcategory'])) {
                $sql .= ' AND p.subcategory = :subcategory';
                $params['subcategory'] = $filters['subcategory'];
            }

            $sql .= ' AND p.price BETWEEN :min_price AND :max_price';
            $params['min_price'] = $filters['min_price'] ?? 0;
            $params['max_price'] = $filters['max_price'] ?? 99999;

            $sort = $filters['sort'] ?? 'newest';
            $order = $sort === 'price_asc'
                ? 'p.price ASC'
                : ($sort === 'price_desc'
                    ? 'p.price DESC'
                    : ($sort === 'best_selling' ? 'p.best_selling_score DESC' : 'p.created_at DESC'));
            $sql .= ' ORDER BY ' . $order;

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            return $stmt->fetchAll();
        } catch (\Throwable $e) {
            return [];
        }
    }

    public static function find(int $id): ?array
    {
        try {
            $stmt = Database::connection()->prepare(
                'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = :id'
            );
            $stmt->execute(['id' => $id]);
            $row = $stmt->fetch();
            return $row ?: null;
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Search suggestions (English + Arabic fields). Used by shop search only.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function suggest(string $query, int $limit = 8): array
    {
        $q = trim($query);
        if ($q === '') {
            return [];
        }

        try {
            $pdo = Database::connection();
            $term = '%' . $q . '%';
            $sql = 'SELECT p.id, p.name, p.name_ar, p.image_url, p.price
                FROM products p
                WHERE p.name LIKE :s1 OR p.name_ar LIKE :s2 OR p.description LIKE :s3 OR p.description_ar LIKE :s4
                ORDER BY p.best_selling_score DESC, p.name ASC
                LIMIT ' . (int) $limit;

            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                's1' => $term,
                's2' => $term,
                's3' => $term,
                's4' => $term,
            ]);
            return $stmt->fetchAll();
        } catch (\Throwable $e) {
            return [];
        }
    }
}

