
# Authorization and Request Validation

## Project Information

- Project: Favorites API
- Framework: NestJS
- Language: TypeScript
- Database: PostgreSQL
- ORM: TypeORM
- Authentication: JWT and Passport
- Development Phase: Week 4, Day 2
- Branch: week-4-auth-endpoints

## 1. Objective

Ensure that protected API endpoints require valid authentication,
validate incoming requests, and enforce resource ownership.

## 2. Authentication

The FavoritesController uses JwtAuthGuard to protect its endpoints.

Authenticated user information is obtained from the JWT strategy
and attached to the request object.

Requests with missing or invalid authentication tokens return
HTTP 401 Unauthorized.

## 3. Authorization

Users can only retrieve or delete favorites that belong to them.

The FavoritesService compares the authenticated user's ID with
the userId associated with the requested favorite.

Unauthorized ownership access returns HTTP 403 Forbidden.

Nonexistent favorites return HTTP 404 Not Found.

This ownership verification helps prevent Broken Object Level
Authorization (BOLA).

## 4. Request Validation

The application uses NestJS ValidationPipe with:

- whitelist: true
- forbidNonWhitelisted: true
- transform: true

These settings validate incoming DTOs, reject unexpected
properties, and transform supported input types.

### CreateFavoriteDto

- propertyId is required and must be a UUID.
- tag is optional and must be a string.
- tag must not exceed 50 characters.
- Client-supplied userId is rejected.

### QueryFavoritesDto

- page must be an integer greater than or equal to 1.
- The default page is 1.
- limit must be between 1 and 100.
- The default limit is 10.
- savedAfter must be a valid date string when provided.
- tag must be a string when provided.

### Route Parameter Validation

ParseUUIDPipe validates UUID route parameters before they
are passed to the service layer.

## 5. Authenticated Request Typing

An AuthenticatedRequest interface defines the expected
authenticated user information:

- user.id: string
- user.email: string

All six FavoritesController methods use this interface.

This improves compile-time type safety and maintainability
without changing runtime authorization behavior.

## 6. Swagger Documentation

Controller-level API response decorators document:

- HTTP 400: Invalid request data or parameters.
- HTTP 401: Invalid or missing authentication token.

Existing endpoint-specific response documentation is retained.

## 7. Manual Security Testing

The following scenarios were exercised during development.

| Test Scenario | Expected Status |
| --- | --- |
| Missing authentication token | 401 |
| Invalid authentication token | 401 |
| Valid authentication token | 200 |
| Invalid property UUID | 400 |
| Missing property ID | 400 |
| Tag exceeding 50 characters | 400 |
| Client-supplied userId | 400 |
| Invalid route UUID | 400 |
| Pagination limit above 100 | 400 |
| Create favorite as owner | 201 |
| Retrieve favorite as owner | 200 |
| Retrieve another user's favorite | 403 |
| Delete another user's favorite | 403 |
| Verify original favorite remains intact | 200 |
| Retrieve nonexistent favorite | 404 |

Two separate test accounts were used to verify resource ownership
and user data isolation.

The pagination limit was also tested directly through PowerShell
to bypass Swagger's client-side validation.

## 8. Automated Testing

### Unit Tests

- Test suites: 1 passed
- Tests: 9 passed
- Failed tests: 0

### End-to-End Tests

- Dedicated database: favorites_week4_test
- Both database migrations executed successfully.
- E2E testing was reported completed.
- Exact test totals require confirmation from the Jest summary.

### Build Verification

- Development compilation reported zero errors.
- Production build was reported completed.

## 9. Database Safety

Manual ownership testing used favorites_week3_test.

A separate favorites_week4_test database was created for
automated end-to-end testing to preserve manual test records
and protect the original application database.

The original favorites_db database must not be used for
destructive automated tests.

## 10. Security Considerations

- Never trust a client-supplied user identity.
- Derive authenticated identity from a validated JWT.
- Verify resource ownership before retrieval or deletion.
- Validate all incoming request data.
- Never commit JWT tokens, passwords, or environment secrets.
- Review database logging before production deployment.
- Consider returning 404 for inaccessible resources if
  resource existence must not be disclosed.

## 11. Summary

Week 4, Day 2 focused on JWT authentication, ownership
authorization, request validation, Swagger documentation,
TypeScript request typing, and regression testing.
