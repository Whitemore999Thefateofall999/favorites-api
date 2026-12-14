import { describe, it, expect, beforeAll, afterAll, jest } from '@jest/globals';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Property } from '../src/favorites/entities/property.entity';
import request from 'supertest';
jest.setTimeout(30000);

describe('Favorites API (e2e)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let propA: Property;
  let propB: Property;
  let tokenA: string;
  let tokenB: string;
  let favoriteId: string;

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const itemsOf = (body: any) => body.data ?? body.items ?? body.results ?? body;

  const signup = (email: string) =>
    http().post('/auth/signup').send({ email, password: 'Passw0rd!123' });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    ds = app.get(DataSource);

    // SAFETY: refuse to wipe anything that is not a test database
    const dbName = String(ds.options.database);
    if (!dbName.includes('test')) {
      throw new Error(`Refusing to run: database "${dbName}" is not a test database`);
    }

    for (const m of ds.entityMetadatas) {
      await ds.query(`TRUNCATE TABLE "${m.tableName}" RESTART IDENTITY CASCADE`);
    }

    const repo = ds.getRepository(Property);
    propA = await repo.save({ title: 'Lekki Duplex', location: 'Lekki', price: 50000000 });
    propB = await repo.save({ title: 'Ikeja Flat', location: 'Ikeja', price: 20000000 });

    tokenA = (await signup('a@test.com')).body.token;
    tokenB = (await signup('b@test.com')).body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    it('signup returns a token', () => {
      expect(tokenA).toBeDefined();
      expect(tokenB).toBeDefined();
    });

    it('rejects a duplicate email with 409', async () => {
      const res = await signup('a@test.com');
      expect(res.status).toBe(409);
    });

       it('rejects a wrong password with 401', async () => {
      await http().post('/auth/login').send({ email: 'a@test.com', password: 'WrongPass123!'}).expect(401);
    });

    it('rejects a too-short password with 400', async () => {
      await http().post('/auth/login').send({ email: 'a@test.com', password: 'wrong' }).expect(400);
    });
    

    it('logs in with correct credentials', async () => {
      const res = await http().post('/auth/login').send({ email: 'a@test.com', password: 'Passw0rd!123' });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });
  });

  describe('Access control', () => {
    it('rejects requests without a token (401)', async () => {
      await http().get('/favorites').expect(401);
    });

    it('rejects requests with a fake token (401)', async () => {
      await http().get('/favorites').set(auth('not.a.real.token')).expect(401);
    });
  });

  describe('Create', () => {
    it('adds a favorite with a tag (201)', async () => {
      const res = await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({ propertyId: propA.id, tag: 'Dream Home' });
      expect(res.status).toBe(201);
      favoriteId = res.body.id;
      expect(favoriteId).toBeDefined();
    });

    it('rejects the same property twice (409)', async () => {
      await http().post('/favorites').set(auth(tokenA)).send({ propertyId: propA.id }).expect(409);
    });

    it('rejects a property that does not exist (404)', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({ propertyId: '123e4567-e89b-12d3-a456-426614174000' })
        .expect(404);
    });

    it('rejects an invalid propertyId (400)', async () => {
      await http().post('/favorites').set(auth(tokenA)).send({ propertyId: 'abc' }).expect(400);
    });

    it('rejects a tag longer than 50 characters (400)', async () => {
      await http()
        .post('/favorites')
        .set(auth(tokenA))
        .send({ propertyId: propB.id, tag: 'x'.repeat(51) })
        .expect(400);
    });
  });

  describe('List, filter and pagination', () => {
    beforeAll(async () => {
      await http().post('/favorites').set(auth(tokenA)).send({ propertyId: propB.id, tag: 'Investment' });
    });

    it('lists all favorites for the user', async () => {
      const res = await http().get('/favorites').set(auth(tokenA)).expect(200);
      expect(itemsOf(res.body)).toHaveLength(2);
    });

    it('paginates with limit=1', async () => {
      const p1 = await http().get('/favorites?page=1&limit=1').set(auth(tokenA)).expect(200);
      const p2 = await http().get('/favorites?page=2&limit=1').set(auth(tokenA)).expect(200);
      expect(itemsOf(p1.body)).toHaveLength(1);
      expect(itemsOf(p2.body)).toHaveLength(1);
      expect(itemsOf(p1.body)[0].id).not.toBe(itemsOf(p2.body)[0].id);
    });

    it('filters by tag', async () => {
      const hit = await http().get('/favorites?tag=Dream Home').set(auth(tokenA)).expect(200);
      expect(itemsOf(hit.body)).toHaveLength(1);
      const miss = await http().get('/favorites?tag=Nothing').set(auth(tokenA)).expect(200);
      expect(itemsOf(miss.body)).toHaveLength(0);
    });

    it('filters by savedAfter', async () => {
      const past = await http().get('/favorites?savedAfter=2020-01-01T00:00:00Z').set(auth(tokenA)).expect(200);
      expect(itemsOf(past.body)).toHaveLength(2);
      const future = await http().get('/favorites?savedAfter=2099-01-01T00:00:00Z').set(auth(tokenA)).expect(200);
      expect(itemsOf(future.body)).toHaveLength(0);
    });

    it('rejects limit above 100 (400)', async () => {
      await http().get('/favorites?limit=500').set(auth(tokenA)).expect(400);
    });
  });

  describe('Ownership and persistence', () => {
    it("does not show user A's favorites to user B", async () => {
      const res = await http().get('/favorites').set(auth(tokenB)).expect(200);
      expect(itemsOf(res.body)).toHaveLength(0);
    });

    it("blocks user B from reading or deleting user A's favorite", async () => {
      const read = await http().get(`/favorites/${favoriteId}`).set(auth(tokenB));
      expect(read.status).toBe(403);
      const del = await http().delete(`/favorites/${favoriteId}`).set(auth(tokenB));
      expect(del.status).toBe(403);
    });

    it('favorites persist after logout: a fresh login still sees them', async () => {
      const login = await http().post('/auth/login').send({ email: 'a@test.com', password: 'Passw0rd!123' });
      const res = await http().get('/favorites').set(auth(login.body.token)).expect(200);
      expect(itemsOf(res.body)).toHaveLength(2);
    });
  });

    describe('Get one and check', () => {
    it('gets a single favorite by id', async () => {
      await http().get(`/favorites/${favoriteId}`).set(auth(tokenA)).expect(200);
    });

    it('checks whether a property is favorited', async () => {
      const yes = await http().get(`/favorites/check/${propA.id}`).set(auth(tokenA)).expect(200);
      expect(yes.body.isFavorited).toBe(true);
      const no = await http().get(`/favorites/check/${propA.id}`).set(auth(tokenB)).expect(200);
      expect(no.body.isFavorited).toBe(false);
    });

    it('rejects a non-UUID favorite id with 400', async () => {
      await http().get('/favorites/abc').set(auth(tokenA)).expect(400);
    });

    it('returns 404 for a valid but unknown favorite id', async () => {
      await http()
        .get('/favorites/123e4567-e89b-12d3-a456-426614174000')
        .set(auth(tokenA))
        .expect(404);
    });

    it('rejects a non-UUID property id on check with 400', async () => {
      await http().get('/favorites/check/abc').set(auth(tokenA)).expect(400);
    });
  });
    describe('Delete', () => {
    it('rejects non-UUID ids on delete with 400', async () => {
      await http().delete('/favorites/abc').set(auth(tokenA)).expect(400);
      await http().delete('/favorites/property/abc').set(auth(tokenA)).expect(400);
    });

    it('deletes by favorite id (200)', async () => {
      await http().delete(`/favorites/${favoriteId}`).set(auth(tokenA)).expect(200);
      await http().delete(`/favorites/${favoriteId}`).set(auth(tokenA)).expect(404);
    });

        it('deletes by property id (200)', async () => {
      await http().delete(`/favorites/property/${propB.id}`).set(auth(tokenA)).expect(200);
      const res = await http().get('/favorites').set(auth(tokenA)).expect(200);
      expect(itemsOf(res.body)).toHaveLength(0);
    });
  });
});