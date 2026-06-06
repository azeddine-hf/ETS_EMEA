<?php

namespace App\Controller\Api;

use App\Document\User;
use App\Transformer\UserTransformer;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api')]
class AccountController extends AbstractApiController
{
    #[Route('/me', name: 'api_me', methods: ['GET'])]
    public function me(
        #[CurrentUser] User $user,
        UserTransformer $userTransformer
    ): JsonResponse {
        return $this->success([
            'user' => $userTransformer->transform($user),
        ]);
    }

    #[Route('/me', name: 'api_me_update', methods: ['PUT'])]
    public function update(
        Request $request,
        #[CurrentUser] User $user,
        DocumentManager $dm,
        ValidatorInterface $validator,
        UserTransformer $userTransformer
    ): JsonResponse {
        $data = $this->getJsonData($request);

        $user->setName((string) ($data['name'] ?? ''));
        $user->setEmail((string) ($data['email'] ?? ''));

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
            'message' => 'Account updated successfully.',
            'user' => $userTransformer->transform($user),
        ]);
    }
}
