<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\User;

final class AuthControllerTest extends ApiTestCase
{
    public function testRegisterUser(): void
    {
        $payload = [
            'name' => 'Alice Carter',
            'email' => 'alice@example.com',
            'password' => 'Password123!',
        ];

        $this->jsonRequest('POST', '/api/register', $payload);

        self::assertResponseStatusCodeSame(201);

        $response = $this->jsonResponse();
        self::assertSame('User registered successfully.', $response['message']);
        self::assertSame('Alice Carter', $response['user']['name']);
        self::assertSame('alice@example.com', $response['user']['email']);
        self::assertArrayNotHasKey('password', $response['user']);

        $user = $this->documentManager->getRepository(User::class)->findOneBy([
            'email' => 'alice@example.com',
        ]);

        self::assertInstanceOf(User::class, $user);
        self::assertNotSame($payload['password'], $user->getPassword());
        self::assertTrue($this->passwordHasher->isPasswordValid($user, $payload['password']));
    }

    public function testPreventDuplicateEmail(): void
    {
        $this->createUser('alice@example.com', 'Existing User');

        $this->jsonRequest('POST', '/api/register', [
            'name' => 'Alice Carter',
            'email' => 'alice@example.com',
            'password' => 'Password123!',
        ]);

        self::assertResponseStatusCodeSame(409);

        $response = $this->jsonResponse();
        self::assertSame('Email already exists.', $response['message']);
    }

    public function testLoginUser(): void
    {
        $this->createUser('alice@example.com', 'Alice Carter', 'Password123!');

        $this->jsonRequest('POST', '/api/login_check', [
            'email' => 'alice@example.com',
            'password' => 'Password123!',
        ]);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertArrayHasKey('token', $response);
        self::assertIsString($response['token']);
        self::assertNotSame('', $response['token']);
    }
}
