<?php

namespace App\Document;

use Doctrine\ODM\MongoDB\Mapping\Annotations as ODM;
use Symfony\Component\Validator\Constraints as Assert;

#[ODM\Document(collection: 'reservations')]
#[ODM\Index(keys: ['userId' => 'asc'])]
#[ODM\Index(keys: ['sessionId' => 'asc'])]
#[ODM\Index(keys: ['userId' => 'asc', 'sessionId' => 'asc', 'status' => 'asc'])]
#[ODM\Index(keys: ['userId' => 'asc', 'sessionId' => 'asc'], options: ['unique' => true, 'partialFilterExpression' => ['status' => 'confirmed']])]
class Reservation
{
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_CANCELLED = 'cancelled';

    #[ODM\Id(strategy: 'AUTO')]
    private ?string $id = null;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    private string $userId;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    private string $sessionId;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $reservedAt;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    #[Assert\Choice(choices: [self::STATUS_CONFIRMED, self::STATUS_CANCELLED], message: 'Status must be either confirmed or cancelled.')]
    private string $status = self::STATUS_CONFIRMED;

    public function __construct()
    {
        $this->reservedAt = new \DateTimeImmutable();
    }

    public function getId(): ?string
    {
        return $this->id;
    }

    public function getUserId(): string
    {
        return $this->userId;
    }

    public function setUserId(string $userId): self
    {
        $this->userId = $userId;

        return $this;
    }

    public function getSessionId(): string
    {
        return $this->sessionId;
    }

    public function setSessionId(string $sessionId): self
    {
        $this->sessionId = $sessionId;

        return $this;
    }

    public function getReservedAt(): \DateTimeImmutable
    {
        return $this->reservedAt;
    }

    public function setReservedAt(\DateTimeImmutable $reservedAt): self
    {
        $this->reservedAt = $reservedAt;

        return $this;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function confirm(): self
    {
        $this->status = self::STATUS_CONFIRMED;

        return $this;
    }

    public function cancel(): self
    {
        $this->status = self::STATUS_CANCELLED;

        return $this;
    }

    public function isConfirmed(): bool
    {
        return $this->status === self::STATUS_CONFIRMED;
    }
}
