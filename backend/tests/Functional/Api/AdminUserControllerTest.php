<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\User;

final class AdminUserControllerTest extends ApiTestCase
{
    public function testAdminCanListUsers(): void
    {
        $admin = $this->createAuthenticatedUser('admin@example.com', 'Admin User', roles: ['ROLE_ADMIN']);
        $this->createUser('candidate1@example.com', 'Candidate One');
        $this->createUser('candidate2@example.com', 'Candidate Two');

        $this->jsonRequest('GET', '/api/users', token: $admin['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertCount(3, $response['data']);
        $emails = array_column($response['data'], 'email');
        sort($emails);
        self::assertSame(['admin@example.com', 'candidate1@example.com', 'candidate2@example.com'], $emails);
        self::assertArrayNotHasKey('password', $response['data'][0]);
    }

    public function testNonAdminCannotListUsers(): void
    {
        $user = $this->createAuthenticatedUser('member@example.com', 'Member User');

        $this->jsonRequest('GET', '/api/users', token: $user['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('Admin access required.', $response['message']);
    }

    public function testAdminCanUpdateUser(): void
    {
        $admin = $this->createAuthenticatedUser('admin@example.com', 'Admin User', roles: ['ROLE_ADMIN']);
        $user = $this->createUser('candidate@example.com', 'Candidate User');

        $this->jsonRequest('PUT', sprintf('/api/users/%s', $user->getId()), [
            'name' => 'Updated Candidate',
            'email' => 'updated-candidate@example.com',
        ], $admin['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('User updated successfully.', $response['message']);
        self::assertSame('Updated Candidate', $response['user']['name']);
        self::assertSame('updated-candidate@example.com', $response['user']['email']);

        $storedUser = $this->documentManager->getRepository(User::class)->find((string) $user->getId());

        self::assertInstanceOf(User::class, $storedUser);
        self::assertSame('Updated Candidate', $storedUser->getName());
        self::assertSame('updated-candidate@example.com', $storedUser->getEmail());
    }

    public function testNonAdminCannotUpdateUser(): void
    {
        $user = $this->createAuthenticatedUser('member@example.com', 'Member User');
        $target = $this->createUser('candidate@example.com', 'Candidate User');

        $this->jsonRequest('PUT', sprintf('/api/users/%s', $target->getId()), [
            'name' => 'Updated Candidate',
            'email' => 'updated-candidate@example.com',
        ], $user['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('Admin access required.', $response['message']);
    }
}
