-- Project 6: Saved Properties / Favorites System
-- Week 3 Day 4: Database relationship tests
-- Run only in favorites_migration_temp.
-- Test records are automatically rolled back.

DO $$
DECLARE
    user1 uuid := uuid_generate_v4();
    user2 uuid := uuid_generate_v4();
    property1 uuid := uuid_generate_v4();
    property2 uuid := uuid_generate_v4();
    missing_property uuid := uuid_generate_v4();
BEGIN
    IF current_database() <> 'favorites_migration_temp' THEN
        RAISE EXCEPTION 'Wrong database. Testing stopped.';
    END IF;

    BEGIN
        -- Create disposable users.
        INSERT INTO users (id, email, password)
        VALUES
            (user1, user1::text || '@example.com', 'test-only'),
            (user2, user2::text || '@example.com', 'test-only');

        -- Create disposable properties.
        INSERT INTO properties (id, title, location, price)
        VALUES
            (property1, 'Test Duplex', 'Lekki', 85000000),
            (property2, 'Test Flat', 'Ikeja', 32000000);

        -- Test many-to-many relationships.
        INSERT INTO favorites ("userId", "propertyId", tag)
        VALUES
            (user1, property1, 'For August Visit'),
            (user1, property2, 'Affordable'),
            (user2, property1, NULL);

        IF (
            SELECT COUNT(*)
            FROM favorites
            WHERE "userId" IN (user1, user2)
        ) <> 3 THEN
            RAISE EXCEPTION 'FAIL: Relationships';
        END IF;

        RAISE NOTICE 'PASS: Many-to-many relationships';

        -- Test SQL joins.
        IF (
            SELECT COUNT(*)
            FROM favorites f
            JOIN users u ON f."userId" = u.id
            JOIN properties p ON f."propertyId" = p.id
            WHERE u.id IN (user1, user2)
        ) <> 3 THEN
            RAISE EXCEPTION 'FAIL: SQL joins';
        END IF;

        RAISE NOTICE 'PASS: SQL joins';

        -- Test optional tags.
        IF NOT EXISTS (
            SELECT 1 FROM favorites
            WHERE "userId" = user2
            AND tag IS NULL
        ) THEN
            RAISE EXCEPTION 'FAIL: Optional tags';
        END IF;

        RAISE NOTICE 'PASS: Optional tags';

        -- Test duplicate prevention.
        BEGIN
            INSERT INTO favorites ("userId", "propertyId")
            VALUES (user1, property1);

            RAISE EXCEPTION 'FAIL: Duplicate prevention';
        EXCEPTION
            WHEN unique_violation THEN
                RAISE NOTICE 'PASS: Duplicate prevention (23505)';
        END;

        -- Test foreign key enforcement.
        BEGIN
            INSERT INTO favorites ("userId", "propertyId")
            VALUES (user1, missing_property);

            RAISE EXCEPTION 'FAIL: Foreign key constraint';
        EXCEPTION
            WHEN foreign_key_violation THEN
                RAISE NOTICE 'PASS: Foreign key constraint (23503)';
        END;

        -- Test user cascade deletion.
        DELETE FROM users WHERE id = user2;

        IF EXISTS (
            SELECT 1 FROM favorites
            WHERE "userId" = user2
        ) THEN
            RAISE EXCEPTION 'FAIL: User cascade deletion';
        END IF;

        RAISE NOTICE 'PASS: User cascade deletion';

        -- Test property cascade deletion.
        DELETE FROM properties WHERE id = property1;

        IF EXISTS (
            SELECT 1 FROM favorites
            WHERE "propertyId" = property1
        ) THEN
            RAISE EXCEPTION 'FAIL: Property cascade deletion';
        END IF;

        RAISE NOTICE 'PASS: Property cascade deletion';

        -- Undo all disposable test changes.
        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback test records';

    EXCEPTION
        WHEN SQLSTATE 'ZX001' THEN
            RAISE NOTICE 'PASS: All test changes rolled back';
    END;
END;
$$;
