<?php


namespace App\Models;

use App\Core\Database;

class Category
{
    private const DEFAULT_CATEGORIES = [
        ['id' => 1, 'name' => 'Men', 'subcategories' => 'Casual,Outerwear,Formal'],
        ['id' => 2, 'name' => 'Women', 'subcategories' => 'Dresses,Casual,Sportswear'],
        ['id' => 3, 'name' => 'Kids', 'subcategories' => 'Boys,Girls'],
    ];

    public static function all(): array
    {
        try {
            $pdo = Database::connection();
            $count = (int) $pdo->query('SELECT COUNT(*) AS count FROM categories')->fetch()['count'];
            if ($count === 0) {
                $stmt = $pdo->prepare('INSERT INTO categories (name, subcategories) VALUES (:name, :subcategories)');
                foreach (self::DEFAULT_CATEGORIES as $category) {
                    $stmt->execute([
                        'name' => $category['name'],
                        'subcategories' => $category['subcategories'],
                    ]);
                }
            }
            $stmt = $pdo->query('SELECT id, name, subcategories FROM categories ORDER BY FIELD(name, "Men", "Women", "Kids"), name ASC');

            return $stmt->fetchAll();
        } catch (\Throwable $e) {
            return self::DEFAULT_CATEGORIES;
        }
    }
}

