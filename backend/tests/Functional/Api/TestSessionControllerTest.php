<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\TestSession;

final class TestSessionControllerTest extends ApiTestCase
{
    public function testListSessionsWithPagination(): void
    {
        $auth = $this->createAuthenticatedUser('sessions@example.com', 'Sessions User');

        for ($index = 1; $index <= 6; $index++) {
            $this->createSession([
                'language' => $index % 2 === 0 ? 'French' : 'English',
                'date' => sprintf('2026-06-%02d', $index),
                'time' => sprintf('%02d:00', 8 + $index),
                'location' => sprintf('Center %d', $index),
                'capacity' => 10,
                'reservedCount' => $index === 6 ? 10 : $index - 1,
            ]);
        }

        $this->jsonRequest('GET', '/api/sessions?page=1&limit=5', token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $firstPage = $this->jsonResponse();
        self::assertCount(5, $firstPage['data']);
        self::assertSame(1, $firstPage['meta']['page']);
        self::assertSame(5, $firstPage['meta']['limit']);
        self::assertSame(6, $firstPage['meta']['total']);
        self::assertSame(2, $firstPage['meta']['pages']);

        $this->jsonRequest('GET', '/api/sessions?page=2&limit=5', token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $secondPage = $this->jsonResponse();
        self::assertCount(1, $secondPage['data']);
        self::assertSame(2, $secondPage['meta']['page']);
        self::assertSame(6, $secondPage['meta']['total']);
        self::assertSame(0, $secondPage['data'][0]['availablePlaces']);
        self::assertTrue($secondPage['data'][0]['isFull']);
    }

    public function testCreateSession(): void
    {
        $auth = $this->createAuthenticatedUser('creator@example.com', 'Session Creator', roles: ['ROLE_ADMIN']);

        $payload = [
            'language' => 'Spanish',
            'date' => '2026-07-15',
            'time' => '14:30',
            'location' => 'Rabat - ETS Center',
            'capacity' => 18,
            'reservedCount' => 0,
        ];

        $this->jsonRequest('POST', '/api/sessions', $payload, $auth['token']);

        self::assertResponseStatusCodeSame(201);

        $response = $this->jsonResponse();
        self::assertSame('Session created successfully.', $response['message']);
        self::assertSame('Spanish', $response['data']['language']);
        self::assertSame(18, $response['data']['capacity']);
        self::assertSame(18, $response['data']['availablePlaces']);

        $session = $this->documentManager->getRepository(TestSession::class)->findOneBy([
            'date' => '2026-07-15',
            'time' => '14:30',
        ]);

        self::assertInstanceOf(TestSession::class, $session);
        self::assertSame('Rabat - ETS Center', $session->getLocation());
    }

    public function testRejectInvalidSession(): void
    {
        $auth = $this->createAuthenticatedUser('validator@example.com', 'Validator User', roles: ['ROLE_ADMIN']);

        $this->jsonRequest('POST', '/api/sessions', [
            'language' => '',
            'date' => '2026-15-40',
            'time' => '25:61',
            'location' => '',
            'capacity' => 0,
            'reservedCount' => 2,
        ], $auth['token']);

        self::assertResponseStatusCodeSame(422);

        $response = $this->jsonResponse();
        self::assertSame('Validation failed.', $response['message']);
        self::assertArrayHasKey('language', $response['errors']);
        self::assertArrayHasKey('date', $response['errors']);
        self::assertArrayHasKey('time', $response['errors']);
        self::assertArrayHasKey('location', $response['errors']);
        self::assertArrayHasKey('capacity', $response['errors']);
        self::assertArrayHasKey('reservedCount', $response['errors']);
    }

    public function testRejectNonAdminSessionCreation(): void
    {
        $auth = $this->createAuthenticatedUser('member@example.com', 'Member User');

        $this->jsonRequest('POST', '/api/sessions', [
            'language' => 'Spanish',
            'date' => '2026-07-15',
            'time' => '14:30',
            'location' => 'Rabat - ETS Center',
            'capacity' => 18,
            'reservedCount' => 0,
        ], $auth['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('Admin access required.', $response['message']);
    }

    public function testAdminCanUpdateSession(): void
    {
        $auth = $this->createAuthenticatedUser('editor@example.com', 'Session Editor', roles: ['ROLE_ADMIN']);
        $session = $this->createSession();

        $this->jsonRequest('PUT', sprintf('/api/sessions/%s', $session->getId()), [
            'language' => 'French',
            'capacity' => 24,
        ], $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('Session updated successfully.', $response['message']);
        self::assertSame('French', $response['data']['language']);
        self::assertSame(24, $response['data']['capacity']);
    }

    public function testRejectNonAdminSessionUpdate(): void
    {
        $auth = $this->createAuthenticatedUser('viewer@example.com', 'Viewer User');
        $session = $this->createSession();

        $this->jsonRequest('PUT', sprintf('/api/sessions/%s', $session->getId()), [
            'language' => 'French',
        ], $auth['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('Admin access required.', $response['message']);
    }

    public function testAdminCanDeleteSession(): void
    {
        $auth = $this->createAuthenticatedUser('deleter@example.com', 'Session Deleter', roles: ['ROLE_ADMIN']);
        $session = $this->createSession([
            'date' => '2026-08-01',
            'time' => '15:00',
        ]);

        $this->jsonRequest('DELETE', sprintf('/api/sessions/%s', $session->getId()), token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('Session deleted successfully.', $response['message']);
        self::assertNull($this->documentManager->getRepository(TestSession::class)->find((string) $session->getId()));
    }

    public function testRejectNonAdminSessionDeletion(): void
    {
        $auth = $this->createAuthenticatedUser('reader@example.com', 'Reader User');
        $session = $this->createSession([
            'date' => '2026-08-02',
            'time' => '16:00',
        ]);

        $this->jsonRequest('DELETE', sprintf('/api/sessions/%s', $session->getId()), token: $auth['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('Admin access required.', $response['message']);
        self::assertInstanceOf(TestSession::class, $this->documentManager->getRepository(TestSession::class)->find((string) $session->getId()));
    }
}
