
# Favorite Creation — POST Endpoint

## Project Information

- Project: Favorites API
- Framework: NestJS
- Language: TypeScript
- Database: PostgreSQL
- ORM: TypeORM
- Authentication: JWT and Passport
- Development Phase: Week 4, Day 3
- Branch: week-4-auth-endpoints

## 1. Objective

Implement and verify secure favorite creation, property
existence validation, duplicate prevention, optional tags,
and concurrent request handling.

## 2. API Endpoint

POST /favorites

Authentication: Bearer JWT token required.

Example request body:

{
  "propertyId": "123e4567-e89b-42d3-a456-426614174999",
  "tag": "Dream Home"
}

The propertyId must reference an existing property.
The tag field is optional and has a maximum length
of 50 characters.

The authenticated user ID is extracted from the JWT
rather than accepted from the request body.

## 3. Favorite Creation Workflow

1. Validate the JWT token.
2. Validate the request body using CreateFavoriteDto.
3. Extract the authenticated user ID.
4. Verify that the requested property exists.
5. Attempt to save the favorite using TypeORM.
6. Retrieve the saved favorite with its related property.
7. Return HTTP 201 Created.

## 4. HTTP Response Codes

| Status | Description |
| --- | --- |
| 201 | Favorite created successfully |
| 400 | Invalid request data |
| 401 | Missing or invalid authentication |
| 404 | Property not found |
| 409 | Property already favorited |

## 5. Duplicate Favorite Prevention

PostgreSQL enforces a composite unique constraint:

UNIQUE ("userId", "propertyId")

Constraint name:

UQ_f9c880e929c6fa3bdb17c3f6d12

This constraint prevents a user from saving the same
property more than once.

Different users can independently save the same property.

Changing the tag does not bypass duplicate prevention.

## 6. Optional Tag Handling

The CreateFavoriteDto uses the following decorators:

- IsOptional
- IsString
- MaxLength(50)

A favorite can be created without providing a tag.
The database permits a null value in the tag column.

## 7. Concurrent Request Handling

Two concurrent HTTP POST requests were dispatched using
PowerShell and System.Net.Http.HttpClient.

Both requests attempted to save the same previously
unsaved property for the same authenticated user.

Expected results:

- One request returns HTTP 201 Created.
- The other returns HTTP 409 Conflict.
- PostgreSQL stores exactly one favorite record.

The database unique constraint protects against duplicate
insertions even when requests overlap.

The concurrency test and database record count
verification were reported completed.

## 8. Improved TypeORM Error Handling

The previous implementation used an unsafe type cast:

(error as any).code

The updated implementation identifies QueryFailedError
instances and examines the underlying PostgreSQL error.

A ConflictException is thrown only when:

- The PostgreSQL error code is 23505.
- The violated constraint is the favorite-specific
  composite unique constraint.

Unrelated database errors are propagated rather than
incorrectly classified as duplicate favorites.

No database migration was required for this improvement.

## 9. Manual Testing

| Scenario | Expected Result |
| --- | --- |
| Save an existing property | 201 |
| Save the same property twice | 409 |
| Save a nonexistent property | 404 |
| Save a property without a tag | 201 |
| Duplicate property with a different tag | 409 |
| Different users save the same property | 201 |
| Concurrent creation requests | 201 and 409 |
| Database record count after concurrency test | 1 |
| Duplicate test after error handling improvement | 409 |

Manual testing was completed as reported during development.

PostgreSQL logs also confirmed successful insertions,
duplicate constraint violations and transaction rollbacks.

## 10. Automated Unit Testing

The original nine unit tests were preserved.

The duplicate favorite test was updated to simulate
a TypeORM QueryFailedError containing the PostgreSQL
error code and specific constraint name.

Two additional unit tests were introduced:

1. Propagate an unrelated unique constraint violation.
2. Propagate other database errors without converting
   them to ConflictException.

Jest mock isolation was improved by replacing
clearAllMocks with resetAllMocks.

Expected total: 11 unit tests.

Unit testing was reported completed.

## 11. End-to-End Testing

Dedicated database: favorites_week4_test

End-to-end testing was reported completed using the
isolated testing database.

Exact Jest test totals require confirmation from the
terminal summary.

## 12. Build Verification

Production build verification was reported completed.

## 13. Database Safety

- favorites_db: Original application database.
- favorites_week3_test: Manual API testing.
- favorites_week4_test: Automated end-to-end testing.

Destructive automated tests must never target the
original application database.

## 14. Security Considerations

- Always derive user identity from a validated JWT.
- Never trust a client-supplied user ID.
- Verify property existence before favorite creation.
- Enforce uniqueness at the database level.
- Handle database errors accurately.
- Never commit JWT tokens or environment secrets.
- Avoid exposing password hashes in application logs.

## 15. Summary

Week 4, Day 3 focused on secure favorite creation,
duplicate prevention, optional tags, concurrency,
TypeORM error handling, and automated regression testing.
