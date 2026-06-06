<?php

namespace App\Controller\Api;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Transformer\TestSessionTransformer;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/sessions')]
class TestSessionController extends AbstractApiController
{
    #[Route('', name: 'api_sessions_index', methods: ['GET'])]
    public function index(
        Request $request,
        DocumentManager $dm,
        TestSessionTransformer $transformer
    ): JsonResponse {
        $page = max(1, (int) $request->query->get('page', 1));
        $limit = min(50, max(1, (int) $request->query->get('limit', 10)));
        $skip = ($page - 1) * $limit;

        $repository = $dm->getRepository(TestSession::class);

        $total = $repository->createQueryBuilder()
            ->count()
            ->getQuery()
            ->execute();

        $sessions = $repository->createQueryBuilder()
            ->sort('date', 'asc')
            ->sort('time', 'asc')
            ->skip($skip)
            ->limit($limit)
            ->getQuery()
            ->execute();

        $data = [];

        foreach ($sessions as $session) {
            $data[] = $transformer->transform($session);
        }

        return $this->success([
            'data' => $data,
            'meta' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => (int) ceil($total / $limit),
            ],
        ]);
    }

    #[Route('/{id}', name: 'api_sessions_show', methods: ['GET'])]
    public function show(
        string $id,
        DocumentManager $dm,
        TestSessionTransformer $transformer
    ): JsonResponse {
        $session = $dm->getRepository(TestSession::class)->find($id);

        if (!$session) {
            return $this->error('Session not found.', 404);
        }

        return $this->success([
            'data' => $transformer->transform($session),
        ]);
    }

    #[Route('', name: 'api_sessions_store', methods: ['POST'])]
    public function store(
        Request $request,
        DocumentManager $dm,
        ValidatorInterface $validator,
        TestSessionTransformer $transformer
    ): JsonResponse {
        if ($response = $this->denyUnlessAdmin()) {
            return $response;
        }

        $data = $this->getJsonData($request);

        $session = new TestSession();
        $session->setLanguage($data['language'] ?? '');
        $session->setDate($data['date'] ?? '');
        $session->setTime($data['time'] ?? '');
        $session->setLocation($data['location'] ?? '');
        $session->setCapacity((int) ($data['capacity'] ?? 0));
        $session->setReservedCount((int) ($data['reservedCount'] ?? 0));

        $errors = $this->validateObject($session, $validator);

        if ($errors) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $dm->persist($session);
        $dm->flush();

        return $this->success([
            'message' => 'Session created successfully.',
            'data' => $transformer->transform($session),
        ], 201);
    }

    #[Route('/{id}', name: 'api_sessions_update', methods: ['PUT'])]
    public function update(
        string $id,
        Request $request,
        DocumentManager $dm,
        ValidatorInterface $validator,
        TestSessionTransformer $transformer
    ): JsonResponse {
        if ($response = $this->denyUnlessAdmin()) {
            return $response;
        }

        $session = $dm->getRepository(TestSession::class)->find($id);

        if (!$session) {
            return $this->error('Session not found.', 404);
        }

        $data = $this->getJsonData($request);

        $session->setLanguage($data['language'] ?? $session->getLanguage());
        $session->setDate($data['date'] ?? $session->getDate());
        $session->setTime($data['time'] ?? $session->getTime());
        $session->setLocation($data['location'] ?? $session->getLocation());

        if (isset($data['capacity'])) {
            $session->setCapacity((int) $data['capacity']);
        }

        $errors = $this->validateObject($session, $validator);

        if ($errors) {
            $dm->refresh($session);

            return $this->error('Validation failed.', 422, $errors);
        }

        $dm->flush();

        return $this->success([
            'message' => 'Session updated successfully.',
            'data' => $transformer->transform($session),
        ]);
    }

    #[Route('/{id}', name: 'api_sessions_delete', methods: ['DELETE'])]
    public function delete(
        string $id,
        DocumentManager $dm
    ): JsonResponse {
        if ($response = $this->denyUnlessAdmin()) {
            return $response;
        }

        $session = $dm->getRepository(TestSession::class)->find($id);

        if (!$session) {
            return $this->error('Session not found.', 404);
        }

        $reservationCount = $dm->getRepository(Reservation::class)
            ->createQueryBuilder()
            ->field('sessionId')->equals($id)
            ->count()
            ->getQuery()
            ->execute();

        if ($reservationCount > 0) {
            return $this->error('Cannot delete a session with existing reservations.', 409);
        }

        $dm->remove($session);
        $dm->flush();

        return $this->success([
            'message' => 'Session deleted successfully.',
        ]);
    }

    private function denyUnlessAdmin(): ?JsonResponse
    {
        if ($this->isGranted('ROLE_ADMIN')) {
            return null;
        }

        return $this->error('Admin access required.', 403);
    }
}
