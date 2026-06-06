<?php

namespace App\Document;

use Doctrine\ODM\MongoDB\Mapping\Annotations as ODM;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

#[ODM\Document(collection: 'test_sessions')]
#[ODM\Index(keys: ['date' => 'asc', 'time' => 'asc'])]
#[ODM\Index(keys: ['language' => 'asc'])]
class TestSession
{
    #[ODM\Id(strategy: 'AUTO')]
    private ?string $id = null;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    #[Assert\Length(max: 100)]
    private string $language;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    #[Assert\Regex(pattern: '/^\d{4}-\d{2}-\d{2}$/', message: 'Date must use the YYYY-MM-DD format.')]
    #[Assert\Date(message: 'Date must be a valid calendar date.')]
    private string $date;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    #[Assert\Regex(pattern: '/^(?:[01]\d|2[0-3]):[0-5]\d$/', message: 'Time must use the HH:MM format.')]
    private string $time;

    #[ODM\Field(type: 'string')]
    #[Assert\NotBlank]
    #[Assert\Length(max: 180)]
    private string $location;

    #[ODM\Field(type: 'int')]
    #[Assert\NotBlank]
    #[Assert\Positive]
    private int $capacity = 1;

    #[ODM\Field(type: 'int')]
    #[Assert\GreaterThanOrEqual(0)]
    private int $reservedCount = 0;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $createdAt;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $updatedAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = new \DateTimeImmutable();
    }

    public function getId(): ?string
    {
        return $this->id;
    }

    public function getLanguage(): string
    {
        return $this->language;
    }

    public function setLanguage(string $language): self
    {
        $this->language = trim($language);
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getDate(): string
    {
        return $this->date;
    }

    public function setDate(string $date): self
    {
        $this->date = trim($date);
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getTime(): string
    {
        return $this->time;
    }

    public function setTime(string $time): self
    {
        $this->time = trim($time);
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getLocation(): string
    {
        return $this->location;
    }

    public function setLocation(string $location): self
    {
        $this->location = trim($location);
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getCapacity(): int
    {
        return $this->capacity;
    }

    public function setCapacity(int $capacity): self
    {
        $this->capacity = $capacity;
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getReservedCount(): int
    {
        return $this->reservedCount;
    }

    public function setReservedCount(int $reservedCount): self
    {
        $this->reservedCount = $reservedCount;
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function incrementReservedCount(): self
    {
        $this->reservedCount++;
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function decrementReservedCount(): self
    {
        $this->reservedCount = max(0, $this->reservedCount - 1);
        $this->updatedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getAvailablePlaces(): int
    {
        return max(0, $this->capacity - $this->reservedCount);
    }

    public function isFull(): bool
    {
        return $this->reservedCount >= $this->capacity;
    }

    #[Assert\Callback]
    public function validateCapacityConsistency(ExecutionContextInterface $context): void
    {
        if ($this->reservedCount > $this->capacity) {
            $context->buildViolation('Reserved count cannot be greater than capacity.')
                ->atPath('reservedCount')
                ->addViolation();
        }
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }
}
