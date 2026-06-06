<?php

namespace App\Transformer;

use App\Document\Reservation;
use App\Document\TestSession;

class ReservationTransformer
{
    public function transform(Reservation $reservation, ?TestSession $session = null): array
    {
        return [
            'id' => $reservation->getId(),
            'userId' => $reservation->getUserId(),
            'sessionId' => $reservation->getSessionId(),
            'reservedAt' => $reservation->getReservedAt()->format(DATE_ATOM),
            'status' => $reservation->getStatus(),
            'session' => $session ? [
                'id' => $session->getId(),
                'language' => $session->getLanguage(),
                'date' => $session->getDate(),
                'time' => $session->getTime(),
                'location' => $session->getLocation(),
                'capacity' => $session->getCapacity(),
                'reservedCount' => $session->getReservedCount(),
                'availablePlaces' => $session->getAvailablePlaces(),
            ] : null,
        ];
    }
}