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
3. Apply database migrations: `npm run typeorm:run`
4. Verify migration status: `npm run typeorm:show`
5. Start the server: `npm run start:dev`

TypeORM automatic synchronization is disabled.
Database schema changes are managed through migrations.

For an existing database created using synchronization,
verify and register its migration baseline before applying
pending migrations.

Swagger UI is available at `http://localhost:3000/api`.
## Database architecture

The database contains three main application entities:

- User: stores registered user accounts.
- Property: stores property information.
- Favorite: connects users and properties through a custom join table.

The Favorite entity supports optional tags and automatic saved timestamps.

A composite unique constraint on userId and propertyId prevents duplicate favorites.

Foreign key constraints enforce valid relationships.
Cascade deletion removes associated favorites when a user or property is deleted.

See [Database Schema](docs/schema.md).

## Database migrations

Database changes are managed using TypeORM migrations.

| Command | Purpose |
|---|---|
| `npm run typeorm:show` | Display migration status |
| `npm run typeorm:run` | Apply pending migrations |
| `npm run typeorm:generate -- src/database/migrations/MigrationName` | Generate a migration |
| `npm run typeorm:revert` | Reverse the last migration |

Always back up existing data before performing potentially destructive migrations.

## Database indexes

The favorites table includes three additional indexes:

- `IDX_favorites_propertyId`
- `IDX_favorites_user_savedAt_id`
- `IDX_favorites_user_tag_savedAt_id`

These indexes support property lookups, pagination,
date sorting, tag filtering and cascade deletion.

## Sample data

Open [seed.sql](docs/seed.sql) in pgAdmin and execute
it against the development database after applying migrations.

The script inserts eight sample properties and avoids
duplicate titles when executed repeatedly in sequence.

## Database relationship testing

The [relationship-tests.sql](docs/relationship-tests.sql)
script verifies:

- Many-to-many relationships
- SQL joins
- Optional tags
- Duplicate favorites prevention
- Foreign key constraints
- User cascade deletion
- Property cascade deletion
- Transaction rollback

Create a separate database named favorites_migration_temp
and apply the TypeORM migrations to it before running the script.

The script creates disposable test records and automatically
rolls back its test data changes.

All eight regression checks passed during Week 3 testing.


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

### Unit tests

Run:

```bash
npm test
```

### End-to-end tests

End-to-end tests use a separate PostgreSQL database.
They refuse to run against a database whose name
does not contain "test".

Create an empty database called `favorites_test`
before running the migrations and tests.

#### Windows PowerShell

```powershell
$previousDb = $env:DB_DATABASE

try {
    $env:DB_DATABASE = "favorites_test"

    npm run typeorm:run

    if ($LASTEXITCODE -eq 0) {
        npm run test:e2e
    }
}
finally {
    $env:DB_DATABASE = $previousDb
}
```

#### macOS or Linux

```bash
DB_DATABASE=favorites_test npm run typeorm:run &&
DB_DATABASE=favorites_test npm run test:e2e
```

Never execute end-to-end tests against the main
development database, `favorites_db`.

## Continuous integration

Every push to `main` and every pull request runs
the build, unit tests, TypeORM migrations and
end-to-end tests on GitHub Actions against a
temporary PostgreSQL database.

See `.github/workflows/ci.yml` for the workflow configuration.