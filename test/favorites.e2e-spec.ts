
import { randomUUID } from 'node:crypto';
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  jest,
} from '@jest/globals';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { Property } from '../src/favorites/entities/property.entity';

jest.setTimeout(60000);

describe('Favorites API (E2E)', () => {
  let app: INestApplication | undefined;
  let ds: DataSource | undefined;

  let propA: Property;
  let propB: Property;

  let tokenA = '';
  let tokenB = '';

  let favoriteId = '';

  const propertyIds: string[] = [];

  // Unique accounts for every test execution.
  const runId = randomUUID().replace(/-/g, '');

  const emailA = `e2e-${runId}-a@tracehut.test`;
  const emailB = `e2e-${runId}-b@tracehut.test`;

  const password = 'Passw0rd!123';

  let safeDatabase = false;

  const http = () => request(app!.getHttpServer());

  const auth = (token: string) => ({
    Authorization: `Bearer ${token}`,
  });

  const itemsOf = (body: any): any[] => {
    const result =
      body?.data ??
      body?.items ??
      body?.results ??
      body;

    return Array.isArray(result) ? result : [];
  };

  const signup = (email: string) =>
    http()
      .post('/auth/signup')
      .send({
        email,
        password,
      });

  // --------------------------------------------------
  // DATABASE SETUP AND SAFETY
  // --------------------------------------------------

  beforeAll(async () => {
    const moduleRef = await Test
      .createTestingModule({
        imports: [AppModule],
      })
      .compile();

    app = moduleRef.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();

    ds = app.get(DataSource);

    // SAFETY CHECK:
    // Refuse to run against a database that is not
    // explicitly named as a test database.

    const dbName = String(ds.options.database ?? '');

    if (!dbName.toLowerCase().endsWith('_test')) {
      throw new Error(
        `E2E TEST STOPPED: "${dbName}" is not an approved test database. ` +
        'The database name must end with _test.',
      );
    }

    safeDatabase = true;

    console.log(`E2E database verified: ${dbName}`);

    // Create isolated test properties.
    const propertyRepository = ds.getRepository(Property);

    propA = await propertyRepository.save({
      title: `E2E Lekki Duplex ${runId}`,
      location: 'Lekki',
      price: 50000000,
    });

    propertyIds.push(propA.id);

    propB = await propertyRepository.save({
      title: `E2E Ikeja Flat ${runId}`,
      location: 'Ikeja',
      price: 20000000,
    });

    propertyIds.push(propB.id);

    // Create unique test accounts.
    const userA = await signup(emailA);
    expect(userA.status).toBe(201);

    tokenA = userA.body.token;

    const userB = await signup(emailB);
    expect(userB.status).toBe(201);

    tokenB = userB.body.token;

    if (!tokenA || !tokenB) {
      throw new Error(
        'E2E setup failed: authentication tokens were not returned.',
      );
    }
  });

  // --------------------------------------------------
  // SAFE CLEANUP
  // --------------------------------------------------

  afterAll(async () => {
    try {
      if (ds && safeDatabase) {
        // Delete only favorites belonging to the
        // unique accounts created by this test run.

        await ds.query(
          `DELETE FROM favorites
           WHERE "userId" IN (
             SELECT id
             FROM users
             WHERE email IN ($1, $2)
           )`,
          [emailA, emailB],
        );

        // Delete only the two unique test accounts.
        await ds.query(
          `DELETE FROM users
           WHERE email IN ($1, $2)`,
          [emailA, emailB],
        );

        // Delete only properties created by this run.
        const propertyRepository = ds.getRepository(Property);

        for (const id of propertyIds) {
          await propertyRepository.delete(id);
        }

        console.log('E2E test records cleaned up successfully.');
      }
    } finally {
      if (app) {
        await app.close();
      }
    }
  });

  // --------------------------------------------------
  // 1. AUTHENTICATION
  // --------------------------------------------------

  describe('Authentication', () => {
    it('creates two test accounts successfully', () => {
      expect(tokenA).toBeDefined();
      expect(tokenB).toBeDefined();
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await signup(emailA);

      expect(res.status).toBe(409);
    });

    it('rejects an incorrect password with 401', async () => {
      await http()
        .post('/auth/login')
        .send({
          email: emailA,
          password: 'WrongPass123!',
        })
        .expect(401);
    });

    it('rejects a password that is too short with 400', async () => {
      await http()
        .post('/auth/login')
        .send({
          email: emailA,
          password: 'wrong',
        })
        .expect(400);
    });

    it('logs in with correct credentials', async () => {
      const res = await http()
        .post('/auth/login')
        .send({
          email: emailA,
          password,
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });
  });

  // --------------------------------------------------
  // 2. ACCESS CONTROL
  // --------------------------------------------------

  describe('Access control', () => {
    it('rejects requests without a JWT token', async () => {
      await http()
        .get('/favorites')
        .expect(401);
    });

    it('rejects requests with an invalid JWT token', async () => {
      await http()
        .get('/favorites')
        .set(auth('not.a.real.token'))
        .expect(401);
    });
  });

  // --------------------------------------------------
  // 3. CREATE FAVORITES
  // --------------------------------------------------

  describe('Create favorites', () => {
    it('creates a favorite successfully with status 201', async () => {
      const res = await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: propA.id,
          tag: 'Dream Home',
        });

      expect(res.status).toBe(201);

      favoriteId = res.body.id;

      expect(favoriteId).toBeDefined();
      expect(res.body.property).toBeDefined();
    });

    it('rejects a duplicate favorite with 409', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: propA.id,
          tag: 'Dream Home',
        })
        .expect(409);
    });

    it('rejects a nonexistent property with 404', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: '123e4567-e89b-12d3-a456-426614174000',
        })
        .expect(404);
    });

    it('rejects an invalid property UUID with 400', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: 'abc',
        })
        .expect(400);
    });

    it('rejects a tag longer than 50 characters with 400', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: propB.id,
          tag: 'x'.repeat(51),
        })
        .expect(400);
    });
  });

  // --------------------------------------------------
  // 4. LIST, FILTER AND PAGINATION
  // --------------------------------------------------

  describe('List, filtering and pagination', () => {
    beforeAll(async () => {
      const res = await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({
          propertyId: propB.id,
          tag: 'Investment',
        });

      expect(res.status).toBe(201);
    });

    it('lists all favorites belonging to the user', async () => {
      const res = await http()
        .get('/favorites')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(res.body)).toHaveLength(2);
    });

    it('supports pagination with limit 1', async () => {
      const page1 = await http()
        .get('/favorites?page=1&limit=1')
        .set(auth(tokenA))
        .expect(200);

      const page2 = await http()
        .get('/favorites?page=2&limit=1')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(page1.body)).toHaveLength(1);
      expect(itemsOf(page2.body)).toHaveLength(1);

      expect(itemsOf(page1.body)[0].id)
        .not.toBe(itemsOf(page2.body)[0].id);
    });

    it('filters favorites by tag', async () => {
      const hit = await http()
        .get('/favorites?tag=Dream%20Home')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(hit.body)).toHaveLength(1);

      const miss = await http()
        .get('/favorites?tag=Nothing')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(miss.body)).toHaveLength(0);
    });

    it('filters favorites by savedAfter date', async () => {
      const past = await http()
        .get('/favorites?savedAfter=2020-01-01T00:00:00Z')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(past.body)).toHaveLength(2);

      const future = await http()
        .get('/favorites?savedAfter=2099-01-01T00:00:00Z')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(future.body)).toHaveLength(0);
    });

    it('rejects a pagination limit above 100', async () => {
      await http()
        .get('/favorites?limit=500')
        .set(auth(tokenA))
        .expect(400);
    });
  });

  // --------------------------------------------------
  // 5. OWNERSHIP AND DATA ISOLATION
  // --------------------------------------------------

  describe('Ownership and persistence', () => {
    it("does not show User A's favorites to User B", async () => {
      const res = await http()
        .get('/favorites')
        .set(auth(tokenB))
        .expect(200);

      expect(itemsOf(res.body)).toHaveLength(0);
    });

    it("prevents User B from reading User A's favorite", async () => {
      await http()
        .get(`/favorites/${favoriteId}`)
        .set(auth(tokenB))
        .expect(403);
    });

    it("prevents User B from deleting User A's favorite", async () => {
      await http()
        .delete(`/favorites/${favoriteId}`)
        .set(auth(tokenB))
        .expect(403);
    });

    it('preserves favorites after logout and fresh login', async () => {
      const login = await http()
        .post('/auth/login')
        .send({
          email: emailA,
          password,
        })
        .expect(200);

      const res = await http()
        .get('/favorites')
        .set(auth(login.body.token))
        .expect(200);

      expect(itemsOf(res.body)).toHaveLength(2);
    });
  });

  // --------------------------------------------------
  // 6. GET ONE AND CHECK FAVORITE STATUS
  // --------------------------------------------------

  describe('Get one and check favorite status', () => {
    it('retrieves a single favorite by ID', async () => {
      await http()
        .get(`/favorites/${favoriteId}`)
        .set(auth(tokenA))
        .expect(200);
    });

    it('returns true when User A has favorited a property', async () => {
      const res = await http()
        .get(`/favorites/check/${propA.id}`)
        .set(auth(tokenA))
        .expect(200);

      expect(res.body.isFavorited).toBe(true);
    });

    it('returns false when User B has not favorited the property', async () => {
      const res = await http()
        .get(`/favorites/check/${propA.id}`)
        .set(auth(tokenB))
        .expect(200);

      expect(res.body.isFavorited).toBe(false);
    });

    it('rejects a non-UUID favorite ID with 400', async () => {
      await http()
        .get('/favorites/abc')
        .set(auth(tokenA))
        .expect(400);
    });

    it('returns 404 for an unknown valid favorite ID', async () => {
      await http()
        .get('/favorites/123e4567-e89b-12d3-a456-426614174000')
        .set(auth(tokenA))
        .expect(404);
    });

    it('rejects a non-UUID property ID on check with 400', async () => {
      await http()
        .get('/favorites/check/abc')
        .set(auth(tokenA))
        .expect(400);
    });
  });

  // --------------------------------------------------
  // 7. DELETE FAVORITES
  // --------------------------------------------------

  describe('Delete favorites', () => {
    it('rejects invalid UUIDs when deleting', async () => {
      await http()
        .delete('/favorites/abc')
        .set(auth(tokenA))
        .expect(400);

      await http()
        .delete('/favorites/property/abc')
        .set(auth(tokenA))
        .expect(400);
    });

    it('deletes a favorite by ID and rejects repeated deletion', async () => {
      await http()
        .delete(`/favorites/${favoriteId}`)
        .set(auth(tokenA))
        .expect(200);

      await http()
        .delete(`/favorites/${favoriteId}`)
        .set(auth(tokenA))
        .expect(404);
    });

    it('returns false after the favorite has been deleted', async () => {
      const res = await http()
        .get(`/favorites/check/${propA.id}`)
        .set(auth(tokenA))
        .expect(200);

      expect(res.body.isFavorited).toBe(false);
    });

    it('deletes a favorite by property ID', async () => {
      await http()
        .delete(`/favorites/property/${propB.id}`)
        .set(auth(tokenA))
        .expect(200);

      const res = await http()
        .get('/favorites')
        .set(auth(tokenA))
        .expect(200);

      expect(itemsOf(res.body)).toHaveLength(0);
    });

    it('returns false after deleting by property ID', async () => {
      const res = await http()
        .get(`/favorites/check/${propB.id}`)
        .set(auth(tokenA))
        .expect(200);

      expect(res.body.isFavorited).toBe(false);
    });

    it('returns 404 when deleting the same property again', async () => {
      await http()
        .delete(`/favorites/property/${propB.id}`)
        .set(auth(tokenA))
        .expect(404);
    });
  });
});
