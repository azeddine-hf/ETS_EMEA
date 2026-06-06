<?php

namespace App\Controller\Api;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\Validator\ValidatorInterface;

abstract class AbstractApiController extends AbstractController
{
    protected function getJsonData(Request $request): array
    {
        $data = json_decode($request->getContent(), true);

        return is_array($data) ? $data : [];
    }

    protected function success(array $data = [], int $status = 200): JsonResponse
    {
        return $this->json($data, $status);
    }

    protected function error(string $message, int $status = 400, array $errors = []): JsonResponse
    {
        return $this->json([
            'message' => $message,
            'errors' => $errors,
        ], $status);
    }

    protected function denyUnlessAdmin(): ?JsonResponse
    {
        if ($this->isGranted('ROLE_ADMIN')) {
            return null;
        }

        return $this->error('Admin access required.', 403);
    }

    protected function validateObject(object $object, ValidatorInterface $validator): array
    {
        $violations = $validator->validate($object);

        return $this->buildErrorsFromViolations($violations);
    }

    protected function validateValue(
        mixed $value,
        Constraint|array $constraints,
        ValidatorInterface $validator,
        string $field
    ): array {
        $violations = $validator->validate($value, $constraints);
        $errors = [];

        foreach ($violations as $violation) {
            $errors[$field][] = $violation->getMessage();
        }

        return $errors;
    }

    protected function mergeErrors(array ...$errorSets): array
    {
        $merged = [];

        foreach ($errorSets as $errors) {
            foreach ($errors as $field => $messages) {
                foreach ($messages as $message) {
                    $merged[$field][] = $message;
                }
            }
        }

        return $merged;
    }

    private function buildErrorsFromViolations(iterable $violations): array
    {
        $errors = [];

        foreach ($violations as $violation) {
            $errors[$violation->getPropertyPath()][] = $violation->getMessage();
        }

        return $errors;
    }
}
