<?php


namespace App\Controllers;

use App\Core\Response;
use App\Models\Category;

class CategoryController
{
    public function index(): void
    {
        Response::json(['data' => Category::all()]);
    }
}

