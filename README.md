# Favorites API

[![CI](https://github.com/Whitemore999Thefateofall999/favorites-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Whitemore999Thefateofall999/favorites-api/actions/workflows/ci.yml)

Backend for a property wishlist: users save properties to a favorites list, tag them (for example "Dream Home"), and come back to them later. Built with NestJS, PostgreSQL and TypeORM.

## Features

- Sign up and log in with JWT authentication
- Add and remove properties from favorites
- List a user's favorites with pagination, tag filter and "saved after" date filter
- Favorites persist after logout, because they are stored per user in PostgreSQL
- Users can only see and delete their own favorites
- Swagger documentation and automated tests (unit and end-to-end) run by GitHub Actions

## Tech stack

NestJS, TypeScript, PostgreSQL, TypeORM, JWT (Passport), Swagger, Jest and Supertest.

## Getting started

1. Install dependencies: `npm install`
2. Create a PostgreSQL database, then create a `.env` file in the project root:

   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   DB_DATABASE=favorites_db
   JWT_SECRET=choose_a_long_random_string
   JWT_EXPIRES_IN=7d
   ```

3. Start the server: `npm run start:dev`

Tables are created automatically outside production (TypeORM `synchronize`). Swagger UI is available at `http://localhost:3000/api`.

## API endpoints

All `/favorites` routes require the header `Authorization: Bearer <token>`.

| Method | Route | Description | Success |
|---|---|---|---|
| POST | `/auth/signup` | Register with `email` and `password`; returns a token | 201 |
| POST | `/auth/login` | Log in; returns a token | 200 |
| POST | `/favorites` | Save a property: `{ "propertyId": "<uuid>", "tag": "Dream Home" }` | 201 |
| GET | `/favorites` | List favorites. Query: `page`, `limit` (max 100), `tag`, `savedAfter` | 200 |
| GET | `/favorites/:id` | Get one favorite | 200 |
| GET | `/favorites/check/:propertyId` | Returns `{ "isFavorited": true/false }` | 200 |
| DELETE | `/favorites/:id` | Remove a favorite by its id | 200 |
| DELETE | `/favorites/property/:propertyId` | Remove a favorite by property id | 200 |

Errors: `400` invalid input or malformed id, `401` missing or invalid token, `403` favorite belongs to another user, `404` not found, `409` already favorited or email already registered.

The list response looks like:

```json
{ "data": [ ... ], "meta": { "total": 2, "page": 1, "limit": 10, "totalPages": 1 } }
```

## Running the tests

Unit tests: `npm test`

End-to-end tests run against a separate database, and they refuse to run on any database whose name does not contain "test". Create an empty database called `favorites_test`, then:

```powershell
$env:DB_DATABASE="favorites_test"; npm run test:e2e
```

On macOS or Linux: `DB_DATABASE=favorites_test npm run test:e2e`

## Continuous integration

Every push to `main` and every pull request runs the build, the unit tests and the end-to-end tests on GitHub Actions against a temporary PostgreSQL database (see `.github/workflows/ci.yml`).