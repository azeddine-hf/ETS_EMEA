<?php

namespace App\Controller\Api;

use App\Document\User;
use App\Transformer\UserTransformer;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api')]
class AuthController extends AbstractApiController
{
    #[Route('/register', name: 'api_register', methods: ['POST'])]
    public function register(
        Request $request,
        DocumentManager $dm,
        UserPasswordHasherInterface $passwordHasher,
        ValidatorInterface $validator,
        UserTransformer $userTransformer
    ): JsonResponse {
        $data = $this->getJsonData($request);

        $name = (string) ($data['name'] ?? '');
        $email = (string) ($data['email'] ?? '');
        $plainPassword = $data['password'] ?? null;

        $user = new User();
        $user->setName($name);
        $user->setEmail($email);
        $user->setRoles(['ROLE_USER']);

        $errors = $this->mergeErrors(
            $this->validateObject($user, $validator),
            $this->validateValue(
                $plainPassword,
                [
                    new Assert\NotBlank(message: 'Password is required.'),
                    new Assert\Length(min: 8, minMessage: 'Password must contain at least 8 characters.'),
                ],
                $validator,
                'password'
            )
        );

        if ($errors) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $existingUser = $dm->getRepository(User::class)->findOneBy([
            'email' => $user->getEmail(),
        ]);

        if ($existingUser) {
            return $this->error('Email already exists.', 409);
        }

        $user->setPassword($passwordHasher->hashPassword($user, (string) $plainPassword));

        $dm->persist($user);
        $dm->flush();

        return $this->success([
            'message' => 'User registered successfully.',
            'user' => $userTransformer->transform($user),
        ], 201);
    }
}
