# ETS Global EMEA Technical Test

## Project description

This repository contains a complete language test booking application built for the ETS Global EMEA technical test.

The application allows a user to:

- register and sign in
- view and update account information
- browse paginated test sessions
- reserve an available session
- view personal reservations
- cancel personal reservations

The project is split into:

```txt
ets-global-test/
|-- backend/   Symfony REST API
|-- frontend/  Next.js application
|-- docker-compose.yml
`-- README.md
```

## Stack versions

### Backend

- PHP 8.3
- Symfony 7.4
- Doctrine MongoDB ODM Bundle 5.6
- MongoDB
- LexikJWTAuthenticationBundle 3.2
- PHPUnit 12.5

### Frontend

- Node.js 20+ recommended
- Next.js 16.2.7
- React 18.3.1
- TypeScript 5.7
- Bootstrap 5.3.8
- Jest 29.7

## Repository structure

```txt
backend/
  src/
  config/
  tests/
  public/
frontend/
  src/
  public/
docker-compose.yml
README.md
```

## Features delivered

### Authentication

- `POST /api/register`
- `POST /api/login_check`
- JWT authentication for protected routes

### User account

- `GET /api/me`
- `PUT /api/me`
- admin user listing and admin user update

### Sessions

- paginated session list
- session details
- session reservation
- session CRUD in the API
- session CRUD in the frontend for admin users only

### Reservations

- create reservation
- list current user reservations
- cancel current user reservation

## Access rules

- any authenticated user can browse sessions and manage personal reservations
- only a user with `ROLE_ADMIN` can create, update, or delete sessions
- only a user with `ROLE_ADMIN` can access user management and update other users' name and email

Registration creates a standard user account with `ROLE_USER`.

If you want to test session management in the frontend, add `ROLE_ADMIN` manually to one MongoDB user document.

The same administrator account is also used for the user management page.

Example user document fragment:

```json
{
  "roles": ["ROLE_USER", "ROLE_ADMIN"]
}
```

## Environment files

The repository already includes the required environment files or equivalents.

### Backend files

- `backend/.env`
- `backend/.env.dev`
- `backend/.env.test`
- `backend/.env.local.example`

### Frontend files

- `frontend/.env.local.example`

Create `frontend/.env.local` from `frontend/.env.local.example` for local development.

### Backend environment values

`backend/.env` and `backend/.env.dev` use:

```env
APP_ENV=dev
APP_SECRET=change-me-in-local-env
MONGODB_URL=mongodb://127.0.0.1:27017
MONGODB_DB=ets_global_test
JWT_SECRET_KEY=%kernel.project_dir%/config/jwt/private.pem
JWT_PUBLIC_KEY=%kernel.project_dir%/config/jwt/public.pem
JWT_PASSPHRASE=change-me
JWT_TOKEN_TTL=3600
CORS_ALLOW_ORIGIN='^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$'
```

### Backend test environment values

`backend/.env.test` uses:

```env
KERNEL_CLASS='App\Kernel'
APP_SECRET='$ecretf0rt3st'
MONGODB_URL=mongodb://127.0.0.1:27017
MONGODB_DB=ets_global_test_test
JWT_SECRET_KEY=%kernel.project_dir%/config/jwt/private.pem
JWT_PUBLIC_KEY=%kernel.project_dir%/config/jwt/public.pem
JWT_PASSPHRASE=change-me
JWT_TOKEN_TTL=3600
CORS_ALLOW_ORIGIN='^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$'
```

### Frontend environment values

Create `frontend/.env.local` with:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Local-only files are intentionally not committed:

- `frontend/.env.local`
- `backend/.env.local`
- `backend/config/jwt/*.pem`

## Local installation

### Prerequisites

- PHP 8.3
- Composer
- MongoDB running locally on `127.0.0.1:27017`
- Node.js 20+
- npm

## MongoDB setup

Create or use these local databases:

- `ets_global_test`
- `ets_global_test_test`

The application uses these collections:

- `users`
- `test_sessions`
- `reservations`

## Backend setup

Open a terminal in `backend/` and run:

```bash
composer install
php bin/console doctrine:mongodb:schema:update --skip-search-indexes
php -S 127.0.0.1:8000 -t public
```

Backend base URL:

```txt
http://127.0.0.1:8000
```

## JWT key generation

If the JWT keys are missing, run this in `backend/`:

```bash
php bin/console lexik:jwt:generate-keypair --overwrite
php bin/console cache:clear
```

Configured passphrase:

```txt
change-me
```

Expected key files:

- `backend/config/jwt/private.pem`
- `backend/config/jwt/public.pem`

## Frontend setup

Open a terminal in `frontend/` and run:

```bash
npm install
npm run dev
```

Frontend URL:

```txt
http://127.0.0.1:3000
```

## API routes

### Authentication

- `POST /api/register`
- `POST /api/login_check`

### Account

- `GET /api/me`
- `PUT /api/me`

### Admin user management

- `GET /api/users`
- `PUT /api/users/{id}`

### Sessions

- `GET /api/sessions?page=1&limit=10`
- `GET /api/sessions/{id}`
- `POST /api/sessions`
- `PUT /api/sessions/{id}`
- `DELETE /api/sessions/{id}`

### Reservations

- `POST /api/reservations`
- `GET /api/my-reservations`
- `DELETE /api/reservations/{id}`

## Postman test flow

Base URL:

```txt
http://127.0.0.1:8000
```

Recommended sequence:

1. Register a user with `POST /api/register`
2. Log in with `POST /api/login_check`
3. Copy the returned JWT token
4. Add `Authorization: Bearer <token>` to protected requests
5. Check `GET /api/me`
6. Update `PUT /api/me`
7. List sessions with `GET /api/sessions?page=1&limit=5`
8. Reserve one session with `POST /api/reservations`
9. List reservations with `GET /api/my-reservations`
10. Cancel a reservation with `DELETE /api/reservations/{id}`

To test admin session management from the frontend:

1. update one user in MongoDB to include `ROLE_ADMIN`
2. log in with that account
3. open `/sessions`
4. use the session management form to create, edit, and delete sessions

To test admin user management from the frontend:

1. update one user in MongoDB to include `ROLE_ADMIN`
2. log in with that account
3. open `/account`
4. click `Manage users`
5. update user name and email from the `/users` page

## Running tests

### Backend

```bash
cd backend
php bin/phpunit
```

### Frontend

```bash
cd frontend
npm test
```

### Frontend production build check

```bash
cd frontend
npm run build
```

## Test coverage included

### Backend PHPUnit coverage

- user registration
- duplicate email rejection
- login
- protected route access
- account retrieval
- account update
- admin user listing
- admin user update
- paginated session listing
- session creation
- invalid session rejection
- admin-only session create, update, delete
- reservation creation
- duplicate reservation rejection
- full session rejection
- reservation listing
- reservation cancellation
- cancel other user reservation rejection

### Frontend Jest coverage

- login form render
- register form render
- sessions page render
- admin session controls render
- users page render
- pagination render
- reservations page render

## Dockerization

The repository includes:

- `docker-compose.yml`
- `backend/Dockerfile`
- `frontend/Dockerfile`

Start the full stack from the project root:

```bash
docker compose up --build
```

Services:

- frontend: `http://localhost:3000`
- backend: `http://localhost:8000`
- MongoDB: `mongodb://localhost:27017`

Docker frontend API URL:

```txt
http://localhost:8000/api
```

## Documentation and execution summary

For a local run:

1. ensure MongoDB is running
2. install backend dependencies with Composer
3. generate JWT keys if needed
4. start the Symfony backend on port `8000`
5. install frontend dependencies with npm
6. start the Next.js frontend on port `3000`
7. open the frontend and register a user
8. optionally assign `ROLE_ADMIN` in MongoDB to test session management and user management

## GitHub repository link

```txt
https://github.com/azeddine-hf/ETS_EMEA.git
```
