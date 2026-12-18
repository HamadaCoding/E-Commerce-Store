<?php


namespace App\Controllers;

use App\Core\Response;
use App\Models\User;

class AuthController
{
    public function register(): void
    {
        $body = json_decode(file_get_contents('php://input'), true) ?: [];
        $name = trim((string) ($body['name'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($name === '' || $email === '' || $password === '') {
            Response::json(['message' => 'Name, email and password are required'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::json(['message' => 'Invalid email format'], 422);
        }
        if (strlen($password) < 6) {
            Response::json(['message' => 'Password must be at least 6 characters'], 422);
        }

        if (User::findByEmail($email)) {
            Response::json(['message' => 'Email already exists'], 409);
        }
        User::create($name, $email, $password);
        Response::json(['message' => 'Account created successfully'], 201);
    }

    public function login(): void
    {
        $body = json_decode(file_get_contents('php://input'), true) ?: [];
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        if ($email === '' || $password === '') {
            Response::json(['message' => 'Email and password are required'], 422);
        }

        $user = User::findByEmail($email);
        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::json(['message' => 'Invalid credentials'], 401);
        }
        $_SESSION['user_id'] = $user['id'];
        Response::json([
            'message' => 'Login successful',
            'user' => ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email']],
        ]);
    }

    public function me(): void
    {
        $userId = (int) ($_SESSION['user_id'] ?? 0);
        if ($userId <= 0) {
            Response::json(['user' => null]);
        }
        $user = User::findById($userId);
        Response::json(['user' => $user]);
    }

    public function logout(): void
    {
        unset($_SESSION['user_id']);
        Response::json(['message' => 'Logged out']);
    }
}

