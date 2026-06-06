<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

final class SecurityTest extends ApiTestCase
{
    public function testProtectedRoutesRequireToken(): void
    {
        $this->jsonRequest('GET', '/api/me');
        self::assertResponseStatusCodeSame(401);

        $meResponse = $this->jsonResponse();
        self::assertArrayHasKey('message', $meResponse);

        $this->jsonRequest('GET', '/api/sessions?page=1&limit=5');
        self::assertResponseStatusCodeSame(401);

        $sessionsResponse = $this->jsonResponse();
        self::assertArrayHasKey('message', $sessionsResponse);

        $this->jsonRequest('POST', '/api/reservations', [
            'sessionId' => '507f1f77bcf86cd799439011',
        ]);
        self::assertResponseStatusCodeSame(401);

        $reservationsResponse = $this->jsonResponse();
        self::assertArrayHasKey('message', $reservationsResponse);
    }
}
