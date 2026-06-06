<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

abstract class ApiTestCase extends WebTestCase
{
    protected KernelBrowser $client;
    protected DocumentManager $documentManager;
    protected UserPasswordHasherInterface $passwordHasher;

    protected function setUp(): void
    {
        parent::setUp();

        self::ensureKernelShutdown();
        $this->client = static::createClient();
        $this->documentManager = static::getContainer()->get(DocumentManager::class);
        $this->passwordHasher = static::getContainer()->get(UserPasswordHasherInterface::class);

        $this->resetDatabase();
    }

    protected function tearDown(): void
    {
        $this->documentManager->clear();

        unset($this->client, $this->documentManager, $this->passwordHasher);

        parent::tearDown();
    }

    protected function jsonRequest(string $method, string $uri, ?array $payload = null, ?string $token = null): void
    {
        $server = [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
        ];

        if ($token !== null) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer ' . $token;
        }

        $content = $payload === null ? null : json_encode($payload, JSON_THROW_ON_ERROR);

        $this->client->request($method, $uri, [], [], $server, $content);
    }

    protected function jsonResponse(): array
    {
        $content = $this->client->getResponse()->getContent();

        self::assertNotFalse($content);

        $response = json_decode($content, true, 512, JSON_THROW_ON_ERROR);

        self::assertIsArray($response);

        return $response;
    }

    protected function createUser(
        ?string $email = null,
        string $name = 'Test User',
        string $password = 'Password123!',
        array $roles = ['ROLE_USER']
    ): User {
        $user = new User();
        $user->setName($name);
        $user->setEmail($email ?? sprintf('user_%s@example.com', bin2hex(random_bytes(4))));
        $user->setRoles($roles);
        $user->setPassword($this->passwordHasher->hashPassword($user, $password));

        $this->documentManager->persist($user);
        $this->documentManager->flush();

        return $user;
    }

    protected function createAuthenticatedUser(
        ?string $email = null,
        string $name = 'Authenticated User',
        string $password = 'Password123!',
        array $roles = ['ROLE_USER']
    ): array {
        $user = $this->createUser($email, $name, $password, $roles);

        return [
            'user' => $user,
            'token' => $this->loginAndGetToken($user->getEmail(), $password),
            'password' => $password,
        ];
    }

    protected function createSession(array $overrides = []): TestSession
    {
        $data = array_merge([
            'language' => 'English',
            'date' => '2026-06-20',
            'time' => '09:00',
            'location' => 'Casablanca - ETS Center',
            'capacity' => 20,
            'reservedCount' => 0,
        ], $overrides);

        $session = new TestSession();
        $session->setLanguage((string) $data['language']);
        $session->setDate((string) $data['date']);
        $session->setTime((string) $data['time']);
        $session->setLocation((string) $data['location']);
        $session->setCapacity((int) $data['capacity']);
        $session->setReservedCount((int) $data['reservedCount']);

        $this->documentManager->persist($session);
        $this->documentManager->flush();

        return $session;
    }

    protected function createReservation(
        User $user,
        TestSession $session,
        string $status = Reservation::STATUS_CONFIRMED
    ): Reservation {
        $reservation = new Reservation();
        $reservation->setUserId((string) $user->getId());
        $reservation->setSessionId((string) $session->getId());

        if ($status === Reservation::STATUS_CANCELLED) {
            $reservation->cancel();
        } else {
            $reservation->confirm();
            $session->incrementReservedCount();
            $this->documentManager->persist($session);
        }

        $this->documentManager->persist($reservation);
        $this->documentManager->flush();

        return $reservation;
    }

    protected function loginAndGetToken(string $email, string $password): string
    {
        $this->jsonRequest('POST', '/api/login_check', [
            'email' => $email,
            'password' => $password,
        ]);

        self::assertResponseStatusCodeSame(200);

        $response = $this->jsonResponse();

        self::assertArrayHasKey('token', $response);
        self::assertIsString($response['token']);
        self::assertNotSame('', $response['token']);

        return $response['token'];
    }

    private function resetDatabase(): void
    {
        $schemaManager = $this->documentManager->getSchemaManager();

        $schemaManager->dropDatabases();
        $schemaManager->createCollections();
        $schemaManager->ensureIndexes();

        $this->documentManager->clear();
    }
}
