
# Authentication and Authorization

## Project Information

- Project: Project 6 — Saved Properties / Favorites API
- Week: 4
- Day: 1
- Topic: Authentication and JWT
- Framework: NestJS
- Database: PostgreSQL
- ORM: TypeORM

## Overview

The Favorites API uses JSON Web Token (JWT)
authentication to identify users and protect
authenticated endpoints.

Passwords are hashed using bcrypt before being
stored in PostgreSQL.

## Authentication Architecture

The authentication module consists of:

| File | Responsibility |
|---|---|
| auth.module.ts | Authentication module configuration |
| auth.controller.ts | Signup and login endpoints |
| auth.service.ts | Authentication business logic |
| jwt-auth.guard.ts | Protected endpoint authentication |
| jwt.strategy.ts | JWT verification and user validation |
| dto/auth.dto.ts | Request validation |
| entities/user.entity.ts | User database entity |

## Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/signup | Register a new user |
| POST | /auth/login | Authenticate an existing user |

## User Registration

The registration process follows these steps:

1. Receive the user's email and password.
2. Validate the submitted request.
3. Check whether the email already exists.
4. Hash the password using bcrypt.
5. Store the user in PostgreSQL.
6. Generate a JWT access token.
7. Return the user's ID, email and token.

Passwords are excluded from authentication responses.

## Password Security

Passwords are hashed using bcrypt with a cost
factor of 10.

During login, bcrypt compares the submitted
password with the stored password hash.

Plaintext passwords are not stored in the database.

## JWT Configuration

JWT configuration is supplied through environment
variables:

- JWT_SECRET
- JWT_EXPIRES_IN

The default token expiration period is seven days.

The JWT payload contains the user's ID as the
subject (sub) and the user's email address.

Passwords must never be included in JWT payloads.

## Protected Endpoints

Authenticated requests include the following header:

    Authorization: Bearer <JWT_TOKEN>

The JWT authentication guard uses Passport to
authenticate incoming requests.

The JWT strategy:

1. Extracts the Bearer token.
2. Verifies the token signature.
3. Checks token expiration.
4. Validates the user against PostgreSQL.
5. Provides the authenticated user's identity.

Invalid or missing tokens are rejected.

## Request Validation

Authentication DTOs use class-validator to enforce:

- Valid email address format.
- String password values.
- Minimum password length of six characters.

The global ValidationPipe rejects unexpected
request properties and invalid input.

## Swagger Documentation

Swagger is available at:

    http://localhost:3000/api

The Swagger interface supports Bearer token
authorization for protected API endpoints.

## Authentication Test Cases

| Test | Expected HTTP Status |
|---|---|
| Successful registration | 201 Created |
| Duplicate registration | 409 Conflict |
| Successful login | 200 OK |
| Incorrect password | 401 Unauthorized |
| Invalid email address | 400 Bad Request |
| Protected request without JWT | 401 Unauthorized |
| Protected request with valid JWT | 200 OK |

## Verification

Manual authentication testing was performed using
Swagger and a separate PostgreSQL testing database.

An authenticated GET /favorites request returned
200 OK with an empty favorites list and valid
pagination metadata.

## Future Security Improvements

- Strengthen password requirements.
- Validate required environment variables.
- Restrict CORS origins in production.
- Prevent sensitive information from appearing in logs.
- Introduce strongly typed JWT payloads.
- Review authentication rate limiting.
- Handle concurrent duplicate registration requests.

## Conclusion

The existing authentication system implements
user registration, password hashing, JWT generation,
token validation and protected endpoint authentication.

The authentication architecture was reviewed and
practically tested during Week 4 Day 1.
