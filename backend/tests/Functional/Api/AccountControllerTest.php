<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\User;

final class AccountControllerTest extends ApiTestCase
{
    public function testGetCurrentUser(): void
    {
        $auth = $this->createAuthenticatedUser('account@example.com', 'Account Owner');

        $this->jsonRequest('GET', '/api/me', token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('account@example.com', $response['user']['email']);
        self::assertSame('Account Owner', $response['user']['name']);
        self::assertArrayNotHasKey('password', $response['user']);
    }

    public function testUpdateCurrentUser(): void
    {
        $auth = $this->createAuthenticatedUser('account@example.com', 'Account Owner');

        $this->jsonRequest('PUT', '/api/me', [
            'name' => 'Updated Account Owner',
            'email' => 'updated@example.com',
        ], $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('Account updated successfully.', $response['message']);
        self::assertSame('Updated Account Owner', $response['user']['name']);
        self::assertSame('updated@example.com', $response['user']['email']);

        $user = $this->documentManager->getRepository(User::class)->find((string) $auth['user']->getId());

        self::assertInstanceOf(User::class, $user);
        self::assertSame('Updated Account Owner', $user->getName());
        self::assertSame('updated@example.com', $user->getEmail());
    }
}
