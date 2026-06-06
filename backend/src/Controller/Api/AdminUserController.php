<?php

namespace App\Controller\Api;

use App\Document\User;
use App\Transformer\UserTransformer;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/users')]
class AdminUserController extends AbstractApiController
{
    #[Route('', name: 'api_users_index', methods: ['GET'])]
    public function index(
        DocumentManager $dm,
        UserTransformer $userTransformer
    ): JsonResponse {
        if ($response = $this->denyUnlessAdmin()) {
            return $response;
        }

        $users = $dm->getRepository(User::class)
            ->createQueryBuilder()
            ->sort('createdAt', 'desc')
            ->getQuery()
            ->execute();

        $data = [];

        foreach ($users as $user) {
            $data[] = $userTransformer->transform($user);
        }

        return $this->success([
            'data' => $data,
        ]);
    }

    #[Route('/{id}', name: 'api_users_update', methods: ['PUT'])]
    public function update(
        string $id,
        Request $request,
        DocumentManager $dm,
        ValidatorInterface $validator,
        UserTransformer $userTransformer
    ): JsonResponse {
        if ($response = $this->denyUnlessAdmin()) {
            return $response;
        }

        $user = $dm->getRepository(User::class)->find($id);

        if (!$user) {
            return $this->error('User not found.', 404);
        }

        $data = $this->getJsonData($request);

        $user->setName((string) ($data['name'] ?? $user->getName()));
        $user->setEmail((string) ($data['email'] ?? $user->getEmail()));

        $errors = $this->validateObject($user, $validator);

        if ($errors) {
            $dm->refresh($user);

            return $this->error('Validation failed.', 422, $errors);
        }

        $existingUser = $dm->getRepository(User::class)->findOneBy([
            'email' => $user->getEmail(),
        ]);

        if ($existingUser && $existingUser->getId() !== $user->getId()) {
            $dm->refresh($user);

            return $this->error('Email already exists.', 409);
        }

        $dm->flush();

        return $this->success([
            'message' => 'User updated successfully.',
            'user' => $userTransformer->transform($user),
        ]);
    }
}
