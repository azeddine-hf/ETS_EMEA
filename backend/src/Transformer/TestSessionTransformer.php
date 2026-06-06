<?php

namespace App\Transformer;

use App\Document\TestSession;

class TestSessionTransformer
{
    public function transform(TestSession $session): array
    {
        return [
            'id' => $session->getId(),
            'language' => $session->getLanguage(),
            'date' => $session->getDate(),
            'time' => $session->getTime(),
            'location' => $session->getLocation(),
            'capacity' => $session->getCapacity(),
            'reservedCount' => $session->getReservedCount(),
            'availablePlaces' => $session->getAvailablePlaces(),
            'isFull' => $session->isFull(),
            'createdAt' => $session->getCreatedAt()->format(DATE_ATOM),
            'updatedAt' => $session->getUpdatedAt()->format(DATE_ATOM),
        ];
    }
}