# Project Setup Walkthrough

This document explains, from zero, how this project was built and why each step exists.

It is written for a beginner who is learning:

- Symfony
- MongoDB with Doctrine ODM
- JWT authentication
- Next.js with the App Router
- frontend/backend communication

This guide is based on the current code in this repository and on the project requirements in `backend/.agent/skill.md`.

Important note:

- this repository does not contain the original full terminal history
- because of that, the commands below are a technical reconstruction from the current codebase
- the reconstruction is written to match the current project state as closely as possible

## 1. Final goal

We wanted to build this structure:

```txt
ets-global-test/
├── backend/   Symfony REST API
├── frontend/  Next.js application
├── docker-compose.yml
└── README.md
```

The application must allow a user to:

- register
- log in with JWT
- read and update their profile
- view language test sessions
- reserve a session
- view their own reservations
- cancel their own reservations

## 2. Step 0: Understand the architecture

Before writing code, it is important to understand the role of each part:

### Backend

The backend is a Symfony API.

Its job is to:

- expose HTTP endpoints such as `/api/register`
- validate data
- talk to MongoDB
- generate JWT tokens
- protect private routes

### Frontend

The frontend is a Next.js app.

Its job is to:

- show pages and forms
- call the Symfony API
- store the JWT token in the browser
- send the token in the `Authorization` header

### MongoDB

MongoDB stores application data:

- users
- test sessions
- reservations

## 3. Local prerequisites

This project was built for a local Windows + Laragon environment.

You need:

- PHP 8.3
- Composer
- MongoDB running locally
- Node.js and npm
- Git optional, but recommended

For this project, MongoDB runs locally on:

```txt
mongodb://127.0.0.1:27017
```

The main database is:

```txt
ets_global_test
```

The automated test database is:

```txt
ets_global_test_test
```

## 4. Step 1: Create the Symfony backend project

The backend lives in:

```txt
backend/
```

### Command

A common way to create this project is:

```bash
composer create-project symfony/skeleton:"7.4.*" backend
```

### Why this command

- `create-project` creates a new Symfony project
- `symfony/skeleton` gives a minimal Symfony app
- `7.4.*` keeps the project aligned with Symfony 7.4

At this point, the app is only a minimal Symfony application. It does not yet know anything about MongoDB, JWT, or REST APIs.

## 4.1 Backend command history reconstruction

If you wanted to rebuild the current backend from zero, a clean sequence would look like this:

```bash
composer create-project symfony/skeleton:"7.4.*" backend
cd backend
composer require symfony/runtime
composer require symfony/security-bundle symfony/validator symfony/serializer
composer require doctrine/mongodb-odm-bundle
composer require lexik/jwt-authentication-bundle
composer require nelmio/cors-bundle
composer require --dev symfony/maker-bundle phpunit/phpunit symfony/browser-kit symfony/css-selector
```

Then:

```bash
php bin/console lexik:jwt:generate-keypair --overwrite
php bin/console doctrine:mongodb:schema:update --skip-search-indexes
```

And finally:

```bash
php -S 127.0.0.1:8000 -t public
```

## 5. Step 2: Install backend packages

After creating the Symfony skeleton, we add the packages required by the technical test.

## 5.1 Runtime packages

These packages are visible in [backend/composer.json](/C:/laragon/www/ets-global-test/backend/composer.json).

### 1. `doctrine/mongodb-odm-bundle`

Purpose:

- connects Symfony to MongoDB
- allows mapping PHP classes to MongoDB documents

Typical command:

```bash
composer require doctrine/mongodb-odm-bundle
```

### 2. `lexik/jwt-authentication-bundle`

Purpose:

- handles JWT authentication
- creates tokens after login
- verifies tokens on protected routes

Typical command:

```bash
composer require lexik/jwt-authentication-bundle
```

### 3. `nelmio/cors-bundle`

Purpose:

- allows the frontend at `localhost:3000` to call the backend at `127.0.0.1:8000`
- without CORS, the browser would block cross-origin API requests

Typical command:

```bash
composer require nelmio/cors-bundle
```

### 4. `symfony/security-bundle`

Purpose:

- user authentication
- password hashing
- route protection
- user providers and firewalls

Typical command:

```bash
composer require symfony/security-bundle
```

### 5. `symfony/validator`

Purpose:

- validate request and document fields
- for example:
  - name is not blank
  - email has a valid format
  - capacity is positive

Typical command:

```bash
composer require symfony/validator
```

### 6. `symfony/serializer`

Purpose:

- helps transform PHP data into JSON-friendly structures
- in this project, we mainly use custom transformers instead of advanced serializer config, but it is still part of the required stack

Typical command:

```bash
composer require symfony/serializer
```

### 7. `symfony/runtime`

Purpose:

- used by [backend/public/index.php](/C:/laragon/www/ets-global-test/backend/public/index.php)
- lets Symfony bootstrap cleanly through `vendor/autoload_runtime.php`

Typical command:

```bash
composer require symfony/runtime
```

### 8. Supporting Symfony packages

These also appear in `composer.json`:

- `symfony/console`
- `symfony/dotenv`
- `symfony/expression-language`
- `symfony/property-access`
- `symfony/property-info`
- `symfony/yaml`

They support:

- Symfony console commands
- environment variable loading
- config parsing
- some internal framework features

## 5.2 Development packages

These packages are for local development and testing.

### 1. `symfony/maker-bundle`

Purpose:

- generates files such as controllers, commands, or other Symfony classes

Typical command:

```bash
composer require --dev symfony/maker-bundle
```

### 2. `phpunit/phpunit`

Purpose:

- backend automated tests

Typical command:

```bash
composer require --dev phpunit/phpunit
```

### 3. `symfony/browser-kit`

Purpose:

- simulate HTTP requests in backend tests

Typical command:

```bash
composer require --dev symfony/browser-kit
```

### 4. `symfony/css-selector`

Purpose:

- usually used with BrowserKit and DomCrawler in tests
- included as part of common Symfony testing setup

Typical command:

```bash
composer require --dev symfony/css-selector
```

## 6. Step 3: Enable the MongoDB PHP extension

This is important:

Composer does not install the PHP MongoDB extension.

The extension must exist in PHP itself.

In [backend/composer.json](/C:/laragon/www/ets-global-test/backend/composer.json), you can see:

```json
"ext-mongodb": "*"
```

That means:

- PHP must load the MongoDB extension
- otherwise the backend cannot run

On Windows/Laragon, this is usually enabled in the PHP installation used by Laragon.

## 7. Step 4: Configure environment variables

The main backend environment file is [backend/.env](/C:/laragon/www/ets-global-test/backend/.env).

It contains:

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

### What each variable means

#### `APP_ENV`

- `dev` means local development mode

#### `APP_SECRET`

- used by Symfony for internal security-related features

#### `MONGODB_URL`

- the MongoDB server address

#### `MONGODB_DB`

- the database name

#### `JWT_SECRET_KEY`

- private key path
- used to sign JWT tokens

#### `JWT_PUBLIC_KEY`

- public key path
- used to verify JWT tokens

#### `JWT_PASSPHRASE`

- protects the private key

#### `JWT_TOKEN_TTL`

- token lifetime in seconds

#### `CORS_ALLOW_ORIGIN`

- allowed browser origins for frontend calls

## 8. Step 5: Generate JWT keys

JWT authentication needs two key files:

- `backend/config/jwt/private.pem`
- `backend/config/jwt/public.pem`

### Command

```bash
php bin/console lexik:jwt:generate-keypair --overwrite
```

### Why this is needed

When the user logs in:

- Symfony verifies email and password
- Lexik creates a signed JWT token
- the frontend stores that token

Without the key files, login would fail because no token could be signed.

## 9. Step 6: Configure Symfony bundles

Installed bundles are registered in [backend/config/bundles.php](/C:/laragon/www/ets-global-test/backend/config/bundles.php).

Current bundles:

- `FrameworkBundle`
- `DoctrineMongoDBBundle`
- `SecurityBundle`
- `LexikJWTAuthenticationBundle`
- `NelmioCorsBundle`
- `MakerBundle` in `dev`

This file tells Symfony which packages should actually be active.

If a package is installed by Composer but not registered here, Symfony will not use it.

## 10. Step 7: Configure MongoDB in Symfony

MongoDB is configured in [backend/config/packages/doctrine_mongodb.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/doctrine_mongodb.yaml).

Important lines:

```yaml
doctrine_mongodb:
    connections:
        default:
            server: '%env(resolve:MONGODB_URL)%'
    default_database: '%env(resolve:MONGODB_DB)%'
```

### What this means

- Symfony reads the MongoDB URL from `.env`
- Symfony reads the database name from `.env`

Then:

```yaml
document_managers:
    default:
        auto_mapping: true
        mappings:
            App:
                type: attribute
                dir: '%kernel.project_dir%/src/Document'
                prefix: 'App\Document'
```

This means:

- document classes live in `src/Document`
- mapping uses PHP attributes like `#[ODM\Document(...)]`

This project uses Doctrine MongoDB ODM, not Doctrine ORM.

That means:

- we do not use SQL tables
- we do not use entities
- we use MongoDB documents

## 11. Step 8: Configure security and JWT

Security config lives in [backend/config/packages/security.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/security.yaml).

## 11.1 Password hashing

```yaml
password_hashers:
    App\Document\User:
        algorithm: auto
```

Meaning:

- when a password is stored, Symfony hashes it
- we never store the plain password in MongoDB

## 11.2 User provider

```yaml
providers:
    app_user_provider:
        mongodb:
            class: App\Document\User
            property: email
```

Meaning:

- Symfony loads users from MongoDB
- the email is the login identifier

## 11.3 Firewalls

There are two important firewalls:

### `login`

```yaml
login:
    pattern: ^/api/login_check
    stateless: true
    json_login:
        check_path: /api/login_check
```

Meaning:

- requests to `/api/login_check` are login requests
- the request body contains JSON
- Symfony checks `email` and `password`
- if valid, Lexik returns a JWT token

### `api`

```yaml
api:
    pattern: ^/api
    stateless: true
    jwt: ~
```

Meaning:

- other `/api` routes require a JWT token
- the token must be sent as:

```txt
Authorization: Bearer <token>
```

## 11.4 Access control

```yaml
access_control:
    - { path: ^/api/register, roles: PUBLIC_ACCESS }
    - { path: ^/api/login_check, roles: PUBLIC_ACCESS }
    - { path: ^/api, roles: ROLE_USER }
```

Meaning:

- anyone can register
- anyone can try to log in
- all other API routes require an authenticated user

## 11.5 Lexik JWT config

JWT-specific config lives in [backend/config/packages/lexik_jwt_authentication.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/lexik_jwt_authentication.yaml).

It binds the JWT bundle to:

- the private key
- the public key
- the passphrase
- token TTL

## 12. Step 9: Configure CORS

Frontend and backend run on different ports:

- frontend: `http://localhost:3000`
- backend: `http://127.0.0.1:8000`

Browsers treat that as cross-origin.

So we added [backend/config/packages/nelmio_cors.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/nelmio_cors.yaml).

This allows the frontend to call:

- `GET`
- `POST`
- `PUT`
- `PATCH`
- `DELETE`

and send headers like:

- `Content-Type`
- `Authorization`

Without this file, the browser would block frontend API calls before Symfony even received them.

## 13. Step 10: Configure routing

Routes are loaded in [backend/config/routes.yaml](/C:/laragon/www/ets-global-test/backend/config/routes.yaml).

```yaml
controllers:
    resource:
        path: ../src/Controller/
        namespace: App\Controller
    type: attribute
```

Meaning:

- Symfony scans controllers
- routes are defined directly with PHP attributes like:

```php
#[Route('/api/register', methods: ['POST'])]
```

Then this extra route exists:

```yaml
api_login_check:
    path: /api/login_check
```

Meaning:

- `/api/login_check` is reserved for the JSON login firewall
- it does not need a custom controller method

## 14. Step 11: Create the application entry point

The web entry point is [backend/public/index.php](/C:/laragon/www/ets-global-test/backend/public/index.php).

This file boots Symfony when the PHP server receives an HTTP request.

### Why this file matters

When you run:

```bash
php -S 127.0.0.1:8000 -t public
```

PHP serves the `public/` folder.

`index.php` is the bridge between:

- the web server
- the Symfony kernel

## 15. Step 12: Create MongoDB document classes

The main domain model lives in:

- [User.php](/C:/laragon/www/ets-global-test/backend/src/Document/User.php)
- [TestSession.php](/C:/laragon/www/ets-global-test/backend/src/Document/TestSession.php)
- [Reservation.php](/C:/laragon/www/ets-global-test/backend/src/Document/Reservation.php)

These are the most important backend classes.

## 15.1 `User` document

Represents:

- one authenticated user

Important fields:

- `id`
- `name`
- `email`
- `password`
- `roles`
- `createdAt`
- `updatedAt`

Important design choices:

- `email` has a unique MongoDB index
- `User` implements Symfony security interfaces
- `getUserIdentifier()` returns the email

Why it matters:

- this lets Symfony treat a MongoDB document as a real login user

## 15.2 `TestSession` document

Represents:

- one language test session

Fields:

- `language`
- `date`
- `time`
- `location`
- `capacity`
- `reservedCount`

Validation:

- `language` cannot be blank
- `date` must be `YYYY-MM-DD`
- `time` must be `HH:MM`
- `capacity` must be positive
- `reservedCount >= 0`
- `reservedCount <= capacity`

Important helper methods:

- `getAvailablePlaces()`
- `isFull()`
- `incrementReservedCount()`
- `decrementReservedCount()`

These methods keep business logic inside the document instead of duplicating math everywhere.

## 15.3 `Reservation` document

Represents:

- one user reservation for one session

Fields:

- `userId`
- `sessionId`
- `reservedAt`
- `status`

Allowed statuses:

- `confirmed`
- `cancelled`

Important indexes:

- index on `userId`
- index on `sessionId`
- index on `userId + sessionId + status`
- partial unique index on confirmed `userId + sessionId`

Why the partial unique index matters:

- it blocks the same user from reserving the same session twice while status is `confirmed`

## 16. Step 13: Create transformers

Transformers live in:

- [UserTransformer.php](/C:/laragon/www/ets-global-test/backend/src/Transformer/UserTransformer.php)
- [TestSessionTransformer.php](/C:/laragon/www/ets-global-test/backend/src/Transformer/TestSessionTransformer.php)
- [ReservationTransformer.php](/C:/laragon/www/ets-global-test/backend/src/Transformer/ReservationTransformer.php)

### Why transformers were added

A document class is the internal data model.

An API response is the external JSON format.

Those are not always the same thing.

Transformers help us:

- return only the fields we want
- hide sensitive fields like password
- shape the response exactly as the frontend expects

Example:

- `User` document contains `password`
- `UserTransformer` does not return `password`

## 17. Step 14: Create a base API controller

We added [AbstractApiController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/AbstractApiController.php).

### Why this file exists

Many controllers need the same helper logic:

- parse JSON request body
- return success JSON
- return error JSON
- build validation error arrays

Instead of copying that code into every controller, we centralized it.

This is a standard cleanup step in API projects.

## 18. Step 15: Create the feature controllers

Controllers live in:

- [AuthController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/AuthController.php)
- [AccountController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/AccountController.php)
- [TestSessionController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/TestSessionController.php)
- [ReservationController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/ReservationController.php)

### How the controllers were physically created

There are two common ways:

#### Option 1: generate with Maker Bundle

Typical commands:

```bash
php bin/console make:controller Api/AuthController
php bin/console make:controller Api/AccountController
php bin/console make:controller Api/TestSessionController
php bin/console make:controller Api/ReservationController
```

This creates controller classes quickly.

#### Option 2: create the files manually

For API projects, manual creation is also common.

That means:

1. create the file in `src/Controller/Api/`
2. give it the correct namespace
3. extend `AbstractApiController`
4. add `#[Route(...)]` attributes
5. inject services through method arguments

In this project, what matters is not whether the file started from Maker or manual creation.

What matters is that each controller now:

- has the correct route
- injects the correct dependencies
- validates input
- returns clean JSON

## 18.1 `AuthController`

Handles:

- `POST /api/register`

### What happens in registration

1. read JSON body
2. extract `name`, `email`, `password`
3. create a new `User` object
4. validate user data
5. check duplicate email
6. hash password
7. persist user in MongoDB
8. return JSON response

### Why login is not inside `AuthController`

Login is handled by Symfony Security + Lexik on:

```txt
/api/login_check
```

That route is processed by the firewall, not by a custom controller method.

## 18.2 `AccountController`

Handles:

- `GET /api/me`
- `PUT /api/me`

### `GET /api/me`

Returns the currently authenticated user.

How Symfony knows the user:

- the request contains a Bearer token
- the JWT firewall validates the token
- Symfony injects the current user into the controller

### `PUT /api/me`

Updates:

- name
- email

Important rules:

- validate input
- prevent duplicate email
- never expose password

## 18.3 `TestSessionController`

Handles:

- list sessions
- show one session
- create session
- update session
- delete session

### Why pagination was added

The requirement explicitly asks for:

```txt
GET /api/sessions?page=1&limit=10
```

So the controller calculates:

- current page
- limit
- skip
- total records
- total pages

Then it returns:

- `data`
- `meta`

### Why delete was protected

Deleting a session with reservations would leave broken reservation references.

So the delete action checks whether reservations already exist before removing the session.

## 18.4 `ReservationController`

Handles:

- `POST /api/reservations`
- `GET /api/my-reservations`
- `DELETE /api/reservations/{id}`

### `POST /api/reservations`

Flow:

1. read `sessionId`
2. validate `sessionId`
3. check that the session exists
4. check that the user does not already have a confirmed reservation
5. atomically increment `reservedCount` only if capacity is still available
6. create reservation
7. return reservation JSON

### Why atomic seat reservation was important

If two users reserve at the same time, a simple PHP check like:

```php
if (!$session->isFull()) { ... }
```

can fail under concurrency.

So the code uses a MongoDB-level update to reserve a seat safely.

### `GET /api/my-reservations`

Returns only reservations for the authenticated user.

### `DELETE /api/reservations/{id}`

Flow:

1. load reservation
2. check ownership
3. reject if already cancelled
4. change status to `cancelled`
5. decrement session `reservedCount`

## 19. Step 16: Create MongoDB indexes and collections

After document classes were ready, MongoDB schema/index sync was needed.

Typical command:

```bash
php bin/console doctrine:mongodb:schema:update --skip-search-indexes
```

### Why this step matters

The PHP attributes define indexes in code.

But MongoDB still needs those indexes physically created in the database.

Examples:

- unique email index
- session date/time index
- reservation duplicate-prevention index

## 20. Step 17: Run the Symfony backend locally

Because Symfony CLI was not required, the backend was started with PHP’s built-in server:

```bash
cd backend
php -S 127.0.0.1:8000 -t public
```

Now the API becomes available at:

```txt
http://127.0.0.1:8000
```

## 21. Step 18: Create the Next.js frontend project

The frontend lives in:

```txt
frontend/
```

### Typical command

To create a project like this from zero, a common command is:

```bash
npx create-next-app@latest frontend --ts --app
```

### Why these flags matter

#### `--ts`

- creates a TypeScript project

#### `--app`

- uses the App Router
- creates `src/app`

This matches the current project structure:

- `src/app/login/page.tsx`
- `src/app/register/page.tsx`
- `src/app/account/page.tsx`
- `src/app/sessions/page.tsx`
- `src/app/reservations/page.tsx`

## 21.1 Frontend command history reconstruction

If you wanted to rebuild the current frontend from zero, a clean sequence would look like this:

```bash
npx create-next-app@latest frontend --ts --app
cd frontend
npm install
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @types/jest @types/node @types/react @types/react-dom
```

Then create or adjust:

- `jest.config.js`
- `jest.setup.ts`
- `next.config.js`
- `src/app/*`
- `src/components/*`
- `src/lib/*`
- `src/types/*`

Then run:

```bash
npm test
npm run build
```

## 22. Step 19: Install frontend packages

Current frontend packages are visible in [frontend/package.json](/C:/laragon/www/ets-global-test/frontend/package.json).

## 22.1 Core packages

### `next`

Purpose:

- React framework
- routing
- page rendering
- build pipeline

### `react`

Purpose:

- UI component library

### `react-dom`

Purpose:

- rendering React into the browser DOM

## 22.2 Testing and TypeScript packages

### `typescript`

Purpose:

- type safety for frontend code

### `jest`

Purpose:

- frontend unit and rendering tests

### `jest-environment-jsdom`

Purpose:

- simulate a browser for React component tests

### `@testing-library/react`

Purpose:

- render components in tests
- query visible text and form fields

### `@testing-library/jest-dom`

Purpose:

- extra test matchers such as `toBeInTheDocument()`

### `@testing-library/user-event`

Purpose:

- simulate user interaction in tests

### `@types/*`

Purpose:

- TypeScript type definitions

## 23. Step 20: Configure frontend environment

The frontend environment file is [frontend/.env.local](/C:/laragon/www/ets-global-test/frontend/.env.local).

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

### Why `NEXT_PUBLIC_` matters

In Next.js:

- only variables starting with `NEXT_PUBLIC_` are exposed to browser code

This variable is used in [frontend/src/lib/api.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/api.ts).

## 24. Step 21: Build the frontend API layer

The most important frontend integration file is [frontend/src/lib/api.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/api.ts).

### Why this file exists

Without it, every page would need to manually write:

- `fetch(...)`
- JSON parsing
- error handling
- auth header handling

So we centralized all API logic.

### What `api.ts` does

It:

- builds the full backend URL
- sends requests with `fetch`
- auto-adds `Content-Type: application/json`
- auto-adds `Authorization: Bearer <token>` when needed
- parses JSON
- throws `ApiError` on failure

### API functions currently exposed

- `register(...)`
- `login(...)`
- `getMe()`
- `updateMe(...)`
- `getSessions(...)`
- `getSession(...)`
- `reserveSession(...)`
- `getMyReservations()`
- `cancelReservation(...)`

This file is one of the best places to study if you are learning how a Next.js frontend talks to a Symfony backend.

## 25. Step 22: Build frontend token storage

Token logic lives in [frontend/src/lib/auth.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/auth.ts).

### Why this file exists

The frontend must:

- save the JWT token after login
- read it for protected requests
- delete it on logout

### Why `localStorage` is used

Because this project uses a browser-based frontend and a separate API backend.

Main functions:

- `getToken()`
- `setToken()`
- `clearToken()`
- `hasToken()`

### Why there is an `isBrowser()` check

Next.js can render on the server.

`localStorage` exists only in the browser.

So we guard access to `window` and `localStorage`.

## 26. Step 23: Create the main frontend layout

The root layout is [frontend/src/app/layout.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/layout.tsx).

This file wraps every page.

It provides:

- HTML shell
- body element
- shared navbar
- main content area

In Next.js App Router, `layout.tsx` is the persistent wrapper around route pages.

## 27. Step 24: Create reusable frontend components

Reusable components live in:

- [Navbar.tsx](/C:/laragon/www/ets-global-test/frontend/src/components/Navbar.tsx)
- [SessionCard.tsx](/C:/laragon/www/ets-global-test/frontend/src/components/SessionCard.tsx)
- [ReservationCard.tsx](/C:/laragon/www/ets-global-test/frontend/src/components/ReservationCard.tsx)
- [Pagination.tsx](/C:/laragon/www/ets-global-test/frontend/src/components/Pagination.tsx)

## 27.1 `Navbar`

Purpose:

- show navigation links
- switch links based on authentication state
- allow logout

Why it is a client component:

- it reads browser token state
- it uses `useRouter`
- it listens for auth changes

## 27.2 `SessionCard`

Purpose:

- display one session
- show session details
- display reserve button

## 27.3 `ReservationCard`

Purpose:

- display one reservation
- show related session details
- allow cancellation

## 27.4 `Pagination`

Purpose:

- move between session pages

This keeps pagination logic separate from the page itself.

## 28. Step 25: Create the frontend pages

Pages live under `frontend/src/app`.

### How pages were physically created

In the Next.js App Router:

- each route is a folder
- the page component is `page.tsx`

Examples:

- `src/app/login/page.tsx` becomes `/login`
- `src/app/register/page.tsx` becomes `/register`
- `src/app/sessions/page.tsx` becomes `/sessions`

So creating a new page usually means:

1. create a folder inside `src/app`
2. add a `page.tsx`
3. export a React component from that file

## 28.1 Login page

File:

- [frontend/src/app/login/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/login/page.tsx)

Behavior:

1. render email/password form
2. submit to `/api/login_check`
3. store JWT token
4. redirect to `/reservations`

Important concepts:

- `useState` stores form state
- `useRouter` performs navigation
- `useEffect` redirects already-authenticated users

## 28.2 Register page

File:

- [frontend/src/app/register/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/register/page.tsx)

Behavior:

1. render name/email/password form
2. submit to `/api/register`
3. on success, redirect to login

## 28.3 Account page

File:

- [frontend/src/app/account/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/account/page.tsx)

Behavior:

1. check token
2. call `/api/me`
3. display current user info
4. allow update with `PUT /api/me`

## 28.4 Sessions page

File:

- [frontend/src/app/sessions/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/sessions/page.tsx)

Behavior:

1. check token
2. call paginated `/api/sessions`
3. render session cards
4. allow reserve action with `/api/reservations`
5. refresh current page after reservation

## 28.5 Reservations page

File:

- [frontend/src/app/reservations/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/reservations/page.tsx)

Behavior:

1. check token
2. call `/api/my-reservations`
3. display user reservations
4. allow cancellation with `DELETE /api/reservations/{id}`

## 29. Step 26: Define frontend types

Types live in:

- [user.ts](/C:/laragon/www/ets-global-test/frontend/src/types/user.ts)
- [session.ts](/C:/laragon/www/ets-global-test/frontend/src/types/session.ts)
- [reservation.ts](/C:/laragon/www/ets-global-test/frontend/src/types/reservation.ts)

### Why types were added

TypeScript is most useful when API shapes are explicit.

These files describe:

- what a `User` looks like
- what a `TestSession` looks like
- what a `Reservation` looks like

This helps:

- code completion
- safer refactoring
- fewer frontend bugs

## 30. Step 27: Handle hydration safely

Next.js renders part of the UI before the browser fully takes over.

That means some values must be stable across:

- server render
- browser render

To avoid hydration mismatches:

- token access is guarded with browser checks
- date formatting was made deterministic in [frontend/src/lib/format.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/format.ts)
- the root body uses `suppressHydrationWarning` in [layout.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/layout.tsx)

## 31. Step 28: Add backend automated tests

Backend tests live in:

- [backend/tests/Functional/Api/ApiTestCase.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/ApiTestCase.php)
- [AuthControllerTest.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/AuthControllerTest.php)
- [SecurityTest.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/SecurityTest.php)
- [AccountControllerTest.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/AccountControllerTest.php)
- [TestSessionControllerTest.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/TestSessionControllerTest.php)
- [ReservationControllerTest.php](/C:/laragon/www/ets-global-test/backend/tests/Functional/Api/ReservationControllerTest.php)

### Why `ApiTestCase` was created

All API tests need:

- a Symfony test client
- a clean MongoDB test database
- helper methods for users, sessions, reservations
- helper method to get JWT tokens

So we centralized that in one base class.

### Why a separate test database was used

The test environment file [backend/.env.test](/C:/laragon/www/ets-global-test/backend/.env.test) points to:

```txt
ets_global_test_test
```

This avoids damaging local development data.

### Backend test command

```bash
cd backend
php bin/phpunit
```

## 32. Step 29: Add frontend automated tests

Frontend tests live in:

- [login-page.test.tsx](/C:/laragon/www/ets-global-test/frontend/src/__tests__/login-page.test.tsx)
- [register-page.test.tsx](/C:/laragon/www/ets-global-test/frontend/src/__tests__/register-page.test.tsx)
- [sessions-page.test.tsx](/C:/laragon/www/ets-global-test/frontend/src/__tests__/sessions-page.test.tsx)
- [pagination.test.tsx](/C:/laragon/www/ets-global-test/frontend/src/__tests__/pagination.test.tsx)
- [reservations-page.test.tsx](/C:/laragon/www/ets-global-test/frontend/src/__tests__/reservations-page.test.tsx)

### Why these tests matter

They confirm the required UI pieces exist:

- login form
- register form
- sessions list
- pagination
- reserve button
- reservations page
- cancel button

### Frontend test command

```bash
cd frontend
npm test
```

## 33. Step 30: Add Docker at the end

The skill explicitly required Docker only after local development worked.

Final Docker files:

- [docker-compose.yml](/C:/laragon/www/ets-global-test/docker-compose.yml)
- [backend/Dockerfile](/C:/laragon/www/ets-global-test/backend/Dockerfile)
- [frontend/Dockerfile](/C:/laragon/www/ets-global-test/frontend/Dockerfile)

### Why Docker was added last

Because Docker adds another layer:

- containers
- port mappings
- image builds
- runtime environment

It is easier to debug the project locally first, then containerize it.

### Root compose command

```bash
docker compose up --build
```

This starts:

- MongoDB
- backend
- frontend

## 34. Step 31: Final project run commands

## 34.1 Run backend locally

```bash
cd backend
composer install
php -S 127.0.0.1:8000 -t public
```

## 34.2 Run frontend locally

```bash
cd frontend
npm install
npm run dev
```

## 34.3 Run backend tests

```bash
cd backend
php bin/phpunit
```

## 34.4 Run frontend tests

```bash
cd frontend
npm test
```

## 34.5 Build frontend for production check

```bash
cd frontend
npm run build
```

## 34.6 Run with Docker

```bash
docker compose up --build
```

## 35. Step 32: Beginner mental model

If you are new, this is the simplest way to think about the whole project:

### Backend request flow

1. browser sends HTTP request
2. `public/index.php` boots Symfony
3. Symfony routing finds the right controller
4. controller reads JSON input
5. controller validates data
6. controller reads/writes MongoDB documents
7. transformer shapes output
8. Symfony returns JSON response

### Frontend flow

1. user opens a page
2. React component renders
3. page calls `api.ts`
4. `api.ts` sends request to Symfony
5. backend returns JSON
6. component stores response in state
7. UI updates

### Authentication flow

1. user submits email/password on `/login`
2. backend validates credentials
3. backend returns JWT token
4. frontend stores token in `localStorage`
5. future requests send `Authorization: Bearer <token>`
6. protected routes now work

## 36. Step 33: The most important files to study first

If you want to understand this project faster, read these files in this order:

1. [backend/.env](/C:/laragon/www/ets-global-test/backend/.env)
2. [backend/config/packages/doctrine_mongodb.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/doctrine_mongodb.yaml)
3. [backend/config/packages/security.yaml](/C:/laragon/www/ets-global-test/backend/config/packages/security.yaml)
4. [backend/src/Document/User.php](/C:/laragon/www/ets-global-test/backend/src/Document/User.php)
5. [backend/src/Controller/Api/AuthController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/AuthController.php)
6. [backend/src/Controller/Api/ReservationController.php](/C:/laragon/www/ets-global-test/backend/src/Controller/Api/ReservationController.php)
7. [frontend/src/lib/api.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/api.ts)
8. [frontend/src/lib/auth.ts](/C:/laragon/www/ets-global-test/frontend/src/lib/auth.ts)
9. [frontend/src/app/login/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/login/page.tsx)
10. [frontend/src/app/sessions/page.tsx](/C:/laragon/www/ets-global-test/frontend/src/app/sessions/page.tsx)

## 37. Step 34: What to practice next

If you want to really learn Symfony + Next.js from this project, practice these one by one:

1. Create a new protected backend route by yourself
2. Add one new frontend page that consumes that route
3. Add one backend PHPUnit test for that route
4. Add one frontend Jest test for that page
5. Trace one request manually from browser to database and back

That is the fastest way to become comfortable with the stack.
