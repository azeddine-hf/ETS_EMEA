<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\Reservation;
use App\Document\TestSession;

final class ReservationControllerTest extends ApiTestCase
{
    public function testReserveAvailableSession(): void
    {
        $auth = $this->createAuthenticatedUser('booking@example.com', 'Booking User');
        $session = $this->createSession([
            'capacity' => 2,
            'reservedCount' => 0,
        ]);

        $this->jsonRequest('POST', '/api/reservations', [
            'sessionId' => (string) $session->getId(),
        ], $auth['token']);

        self::assertResponseStatusCodeSame(201);

        $response = $this->jsonResponse();
        self::assertSame('Session reserved successfully.', $response['message']);
        self::assertSame('confirmed', $response['data']['status']);

        $storedSession = $this->documentManager->getRepository(TestSession::class)->find((string) $session->getId());
        self::assertInstanceOf(TestSession::class, $storedSession);
        self::assertSame(1, $storedSession->getReservedCount());
    }

    public function testRejectDuplicateReservation(): void
    {
        $auth = $this->createAuthenticatedUser('duplicate@example.com', 'Duplicate User');
        $session = $this->createSession();

        $this->createReservation($auth['user'], $session);

        $this->jsonRequest('POST', '/api/reservations', [
            'sessionId' => (string) $session->getId(),
        ], $auth['token']);

        self::assertResponseStatusCodeSame(409);

        $response = $this->jsonResponse();
        self::assertSame('You have already reserved this session.', $response['message']);
    }

    public function testRejectFullSession(): void
    {
        $auth = $this->createAuthenticatedUser('full@example.com', 'Full Session User');
        $session = $this->createSession([
            'capacity' => 1,
            'reservedCount' => 1,
        ]);

        $this->jsonRequest('POST', '/api/reservations', [
            'sessionId' => (string) $session->getId(),
        ], $auth['token']);

        self::assertResponseStatusCodeSame(422);

        $response = $this->jsonResponse();
        self::assertSame('No available places for this session.', $response['message']);
    }

    public function testListOwnReservations(): void
    {
        $auth = $this->createAuthenticatedUser('owner@example.com', 'Owner User');
        $otherUser = $this->createUser('other@example.com', 'Other User');
        $ownSession = $this->createSession([
            'language' => 'German',
            'location' => 'Casablanca - ETS Center',
        ]);
        $otherSession = $this->createSession([
            'date' => '2026-06-21',
            'time' => '11:00',
            'location' => 'Rabat - ETS Center',
        ]);

        $this->createReservation($auth['user'], $ownSession);
        $this->createReservation($otherUser, $otherSession);

        $this->jsonRequest('GET', '/api/my-reservations', token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertCount(1, $response['data']);
        self::assertSame((string) $auth['user']->getId(), $response['data'][0]['userId']);
        self::assertSame('German', $response['data'][0]['session']['language']);
        self::assertSame('Casablanca - ETS Center', $response['data'][0]['session']['location']);
    }

    public function testCancelOwnReservation(): void
    {
        $auth = $this->createAuthenticatedUser('cancel@example.com', 'Cancel User');
        $session = $this->createSession();
        $reservation = $this->createReservation($auth['user'], $session);

        $this->jsonRequest('DELETE', sprintf('/api/reservations/%s', $reservation->getId()), token: $auth['token']);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();
        self::assertSame('Reservation cancelled successfully.', $response['message']);
        self::assertSame(Reservation::STATUS_CANCELLED, $response['data']['status']);

        $storedReservation = $this->documentManager->getRepository(Reservation::class)->find((string) $reservation->getId());
        $storedSession = $this->documentManager->getRepository(TestSession::class)->find((string) $session->getId());

        self::assertInstanceOf(Reservation::class, $storedReservation);
        self::assertSame(Reservation::STATUS_CANCELLED, $storedReservation->getStatus());
        self::assertInstanceOf(TestSession::class, $storedSession);
        self::assertSame(0, $storedSession->getReservedCount());
    }

    public function testRejectCancellingAnotherUserReservation(): void
    {
        $auth = $this->createAuthenticatedUser('owner@example.com', 'Owner User');
        $otherUser = $this->createUser('other@example.com', 'Other User');
        $session = $this->createSession();
        $reservation = $this->createReservation($otherUser, $session);

        $this->jsonRequest('DELETE', sprintf('/api/reservations/%s', $reservation->getId()), token: $auth['token']);

        self::assertResponseStatusCodeSame(403);

        $response = $this->jsonResponse();
        self::assertSame('You cannot cancel another user reservation.', $response['message']);

        $storedReservation = $this->documentManager->getRepository(Reservation::class)->find((string) $reservation->getId());
        $storedSession = $this->documentManager->getRepository(TestSession::class)->find((string) $session->getId());

        self::assertInstanceOf(Reservation::class, $storedReservation);
        self::assertSame(Reservation::STATUS_CONFIRMED, $storedReservation->getStatus());
        self::assertInstanceOf(TestSession::class, $storedSession);
        self::assertSame(1, $storedSession->getReservedCount());
    }
}
