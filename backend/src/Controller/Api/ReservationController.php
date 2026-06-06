<?php

namespace App\Controller\Api;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use App\Transformer\ReservationTransformer;
use Doctrine\ODM\MongoDB\DocumentManager;
use MongoDB\BSON\ObjectId;
use MongoDB\BSON\UTCDateTime;
use MongoDB\Driver\Exception\BulkWriteException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api')]
class ReservationController extends AbstractApiController
{
    #[Route('/my-reservations', name: 'api_my_reservations', methods: ['GET'])]
    public function myReservations(
        #[CurrentUser] User $user,
        DocumentManager $dm,
        ReservationTransformer $transformer
    ): JsonResponse {
        $reservations = $dm->getRepository(Reservation::class)
            ->createQueryBuilder()
            ->field('userId')->equals($user->getId())
            ->sort('reservedAt', 'desc')
            ->getQuery()
            ->execute();

        $data = [];

        foreach ($reservations as $reservation) {
            $session = $dm->getRepository(TestSession::class)->find($reservation->getSessionId());
            $data[] = $transformer->transform($reservation, $session);
        }

        return $this->success([
            'data' => $data,
        ]);
    }

    #[Route('/reservations', name: 'api_reservations_store', methods: ['POST'])]
    public function reserve(
        Request $request,
        #[CurrentUser] User $user,
        DocumentManager $dm,
        ReservationTransformer $transformer,
        ValidatorInterface $validator
    ): JsonResponse {
        $data = $this->getJsonData($request);
        $sessionId = $data['sessionId'] ?? null;

        $errors = $this->validateValue(
            $sessionId,
            [
                new Assert\NotBlank(message: 'sessionId is required.'),
                new Assert\Type(type: 'string', message: 'sessionId must be a string.'),
            ],
            $validator,
            'sessionId'
        );

        if (!$errors && !$this->isValidObjectId((string) $sessionId)) {
            $errors['sessionId'][] = 'sessionId must be a valid session identifier.';
        }

        if ($errors) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $sessionId = (string) $sessionId;
        $session = $dm->getRepository(TestSession::class)->find($sessionId);

        if (!$session) {
            return $this->error('Session not found.', 404);
        }

        $existingReservation = $dm->getRepository(Reservation::class)->findOneBy([
            'userId' => $user->getId(),
            'sessionId' => $sessionId,
            'status' => Reservation::STATUS_CONFIRMED,
        ]);

        if ($existingReservation) {
            return $this->error('You have already reserved this session.', 409);
        }

        $sessionObjectId = new ObjectId($sessionId);
        $seatReservation = $dm->getDocumentCollection(TestSession::class)->updateOne(
            [
                '_id' => $sessionObjectId,
                '$expr' => [
                    '$lt' => ['$reservedCount', '$capacity'],
                ],
            ],
            [
                '$inc' => ['reservedCount' => 1],
                '$set' => ['updatedAt' => $this->nowUtc()],
            ]
        );

        if ($seatReservation->getModifiedCount() !== 1) {
            return $this->error('No available places for this session.', 422);
        }

        $reservation = new Reservation();
        $reservation->setUserId($user->getId());
        $reservation->setSessionId($sessionId);
        $reservation->confirm();

        try {
            $dm->persist($reservation);
            $dm->flush();
        } catch (\Throwable $exception) {
            $this->releaseReservedSeat($dm, $sessionObjectId);

            if ($this->isDuplicateReservationException($exception)) {
                return $this->error('You have already reserved this session.', 409);
            }

            return $this->error('Unable to reserve this session right now.', 500);
        }

        $dm->refresh($session);

        return $this->success([
            'message' => 'Session reserved successfully.',
            'data' => $transformer->transform($reservation, $session),
        ], 201);
    }

    #[Route('/reservations/{id}', name: 'api_reservations_cancel', methods: ['DELETE'])]
    public function cancel(
        string $id,
        #[CurrentUser] User $user,
        DocumentManager $dm,
        ReservationTransformer $transformer
    ): JsonResponse {
        $reservation = $dm->getRepository(Reservation::class)->find($id);

        if (!$reservation) {
            return $this->error('Reservation not found.', 404);
        }

        if ($reservation->getUserId() !== $user->getId()) {
            return $this->error('You cannot cancel another user reservation.', 403);
        }

        if (!$reservation->isConfirmed()) {
            return $this->error('Reservation is already cancelled.', 422);
        }

        $session = $dm->getRepository(TestSession::class)->find($reservation->getSessionId());

        $reservation->cancel();

        if ($session) {
            $session->decrementReservedCount();
            $dm->persist($session);
        }

        $dm->persist($reservation);
        $dm->flush();

        return $this->success([
            'message' => 'Reservation cancelled successfully.',
            'data' => $transformer->transform($reservation, $session),
        ]);
    }

    private function releaseReservedSeat(DocumentManager $dm, ObjectId $sessionObjectId): void
    {
        $dm->getDocumentCollection(TestSession::class)->updateOne(
            [
                '_id' => $sessionObjectId,
                'reservedCount' => ['$gt' => 0],
            ],
            [
                '$inc' => ['reservedCount' => -1],
                '$set' => ['updatedAt' => $this->nowUtc()],
            ]
        );
    }

    private function isDuplicateReservationException(\Throwable $exception): bool
    {
        if ($exception instanceof BulkWriteException && $exception->getCode() === 11000) {
            return true;
        }

        if (str_contains($exception->getMessage(), 'E11000 duplicate key error')) {
            return true;
        }

        $previous = $exception->getPrevious();

        return $previous instanceof \Throwable
            ? $this->isDuplicateReservationException($previous)
            : false;
    }

    private function nowUtc(): UTCDateTime
    {
        return new UTCDateTime((int) floor(microtime(true) * 1000));
    }

    private function isValidObjectId(string $value): bool
    {
        try {
            new ObjectId($value);

            return true;
        } catch (\Throwable) {
            return false;
        }
    }
}
