import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Connection } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

// Runs the real application on a real MongoDB (see vitest.config.e2e.ts).
describe('FindIt API (e2e)', () => {
  let app: INestApplication<App>;
  let owner: Session;
  let claimant: Session;
  let other: Session;
  let admin: Session;

  type Session = { id: string; token: string; email: string };
  const password = 'a-long-password';
  const missingId = '507f1f77bcf86cd799439011';

  const http = () => request(app.getHttpServer());
  const as = (session: Session) => ({
    get: (url: string) => http().get(url).auth(session.token, { type: 'bearer' }),
    post: (url: string, body: object) => http().post(url).auth(session.token, { type: 'bearer' }).send(body),
    patch: (url: string, body: object) => http().patch(url).auth(session.token, { type: 'bearer' }).send(body),
    delete: (url: string) => http().delete(url).auth(session.token, { type: 'bearer' }),
  });

  async function login(email: string): Promise<Session> {
    const res = await http().post('/auth/login').send({ email, password }).expect(201);
    return { id: res.body.user.id, token: res.body.access_token, email };
  }

  async function signUp(name: string): Promise<Session> {
    const email = `${name}@example.com`;
    await http().post('/auth/register').send({ fullName: name, email, password }).expect(201);
    return login(email);
  }

  const itemBody = (changes: object = {}) => ({
    title: 'Blue backpack',
    description: 'Contains a small notebook',
    category: 'Bags',
    type: 'FOUND',
    location: 'Main library',
    ...changes,
  });

  async function createItem(session: Session, changes: object = {}): Promise<string> {
    const res = await as(session).post('/items', itemBody(changes)).expect(201);
    return res.body._id;
  }

  async function createClaim(session: Session, itemId: string): Promise<string> {
    const res = await as(session)
      .post('/claims', { itemId, description: 'I can describe the notebook.' })
      .expect(201);
    return res.body._id;
  }

  const count = (values: (string | number)[]) =>
    values.reduce<Record<string, number>>((n, value) => ({ ...n, [value]: (n[value] ?? 0) + 1 }), {});
  const itemStatus = async (id: string) => (await as(owner).get(`/items/${id}`)).body.status;
  const claimStatus = async (id: string) => (await as(admin).get(`/claims/${id}`)).body.status;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const connection = app.get<Connection>(getConnectionToken());
    if (!connection.name.endsWith('_e2e')) {
      throw new Error(`Refusing to erase "${connection.name}": the e2e database name must end with _e2e`);
    }
    await connection.dropDatabase();
    await connection.syncIndexes();

    owner = await signUp('owner');
    claimant = await signUp('claimant');
    other = await signUp('other');
    await http()
      .post('/auth/admin/setup')
      .send({ fullName: 'Admin', email: 'admin@example.com', password, setupToken: process.env.ADMIN_SETUP_TOKEN })
      .expect(201);
    admin = await login('admin@example.com');
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  describe('authentication', () => {
    it('stores a bcrypt hash and never returns the password', async () => {
      const res = await http()
        .post('/auth/register')
        .send({ fullName: 'Hashed', email: 'HASHED@example.com', password })
        .expect(201);
      expect(res.body).toMatchObject({ email: 'hashed@example.com', role: 'USER' });
      expect(res.body.password).toBeUndefined();

      const connection = app.get<Connection>(getConnectionToken());
      const stored = await connection.collection('users').findOne({ email: 'hashed@example.com' });
      expect(stored?.password).toMatch(/^\$2[aby]\$10\$/);
    });

    it.each([
      ['a duplicate e-mail', { email: 'OWNER@example.com' }, 409],
      ['an invalid e-mail', { email: 'nope' }, 400],
      ['a blank name', { fullName: '   ' }, 400],
      ['a short password', { password: 'short' }, 400],
      ['a password over 72 bytes', { password: 'a'.repeat(73) }, 400],
      ['a role', { role: 'ADMIN' }, 400],
    ])('refuses to register with %s', async (_name, changes, status) => {
      await http()
        .post('/auth/register')
        .send({ fullName: 'New', email: 'new@example.com', password, ...changes })
        .expect(status);
    });

    it('refuses wrong credentials, missing tokens and forged tokens', async () => {
      await http().post('/auth/login').send({ email: owner.email, password: 'wrong-password' }).expect(401);
      await http().post('/auth/login').send({ email: 'nobody@example.com', password }).expect(401);
      await http().get('/items').expect(401);
      const [header, payload] = owner.token.split('.');
      await http().get('/items').auth(`${header}.${payload}.forged`, { type: 'bearer' }).expect(401);
    });

    it('allows a single admin setup', async () => {
      const body = { fullName: 'Second', email: 'second@example.com', password };
      await http().post('/auth/admin/setup').send({ ...body, setupToken: 'x'.repeat(40) }).expect(401);
      await http().post('/auth/admin/setup').send({ ...body, setupToken: process.env.ADMIN_SETUP_TOKEN }).expect(409);
    });
  });

  describe('users', () => {
    it('limits the user list to admins and paginates it', async () => {
      await as(owner).get('/users').expect(403);
      const res = await as(admin).get('/users?page=2&limit=2').expect(200);
      expect(res.body).toMatchObject({ page: 2, limit: 2 });
      expect(res.body.data).toHaveLength(2);
      expect(JSON.stringify(res.body)).not.toContain('password');
    });

    it('lets users read and update only their own profile', async () => {
      await as(owner).get(`/users/${claimant.id}`).expect(403);
      await as(owner).patch(`/users/${claimant.id}`, { fullName: 'Hacked' }).expect(403);
      const res = await as(owner).patch(`/users/${owner.id}`, { fullName: ' Renamed ' }).expect(200);
      expect(res.body.fullName).toBe('Renamed');
      await as(owner).patch(`/users/${owner.id}`, { fullName: null }).expect(400);
      await as(owner).patch(`/users/${owner.id}`, { role: 'ADMIN' }).expect(400);
      await as(owner).patch(`/users/${owner.id}`, { email: claimant.email }).expect(409);
    });

    it('deletes a user with their content, reopens promised items and revokes the token', async () => {
      const leaving = await signUp('leaving');
      const theirItem = await createItem(leaving);
      const claimOnTheirItem = await createClaim(claimant, theirItem);
      const promisedItem = await createItem(owner);
      const theirClaim = await createClaim(leaving, promisedItem);
      await as(owner).patch(`/claims/${theirClaim}`, { status: 'APPROVED' }).expect(200);

      await as(owner).delete(`/users/${leaving.id}`).expect(403);
      await as(admin).delete(`/users/${leaving.id}`).expect(200);

      await as(leaving).get('/items').expect(401);
      await as(admin).get(`/items/${theirItem}`).expect(404);
      await as(admin).get(`/claims/${claimOnTheirItem}`).expect(404);
      await as(admin).get(`/claims/${theirClaim}`).expect(404);
      expect(await itemStatus(promisedItem)).toBe('OPEN');
    });

    it('does not let an admin delete their own account', async () => {
      await as(admin).delete(`/users/${admin.id}`).expect(409);
    });
  });

  describe('items', () => {
    it('searches, filters, sorts and paginates', async () => {
      const first = await createItem(other, { title: 'Umbrella (red)', category: 'Accessories', location: 'Gym' });
      const second = await createItem(other, { title: 'Umbrella black', category: 'Accessories', type: 'LOST' });
      const ids = async (query: string) =>
        (await as(owner).get(`/items?${query}`).expect(200)).body.data.map((item: { _id: string }) => item._id);

      expect(await ids('search=umbrella')).toEqual([second, first]);
      expect(await ids('search=umbrella&sort=oldest&limit=1&page=2')).toEqual([second]);
      expect(await ids('search=umbrella&type=LOST')).toEqual([second]);
      expect(await ids('category=accessories&location=gym')).toEqual([first]);
      expect(await ids(`userId=${other.id}`)).toEqual([second, first]);
      expect(await ids(`search=${encodeURIComponent('(red')}`)).toEqual([first]);
      expect(await ids(`category=${encodeURIComponent('.*')}`)).toEqual([]);
      await as(owner).get('/items?limit=101').expect(400);
    });

    it('shows the owner name but not their e-mail', async () => {
      const id = await createItem(owner);
      const res = await as(other).get(`/items/${id}`).expect(200);
      expect(res.body.userId).toEqual({ _id: owner.id, fullName: expect.any(String) });
    });

    it.each([
      ['a blank title', { title: '  ' }],
      ['an unknown type', { type: 'STOLEN' }],
      ['a script URL as image', { image: 'javascript:alert(1)' }],
      ['another owner', { userId: missingId }],
    ])('refuses to create an item with %s', async (_name, changes) => {
      await as(owner).post('/items', itemBody(changes)).expect(400);
    });

    it('is changed and deleted only by its owner or an admin', async () => {
      const id = await createItem(owner);
      await as(other).patch(`/items/${id}`, { title: 'Mine now' }).expect(403);
      await as(other).delete(`/items/${id}`).expect(403);
      await as(owner).patch(`/items/${id}`, { title: null }).expect(400);
      await as(admin).patch(`/items/${id}`, { title: 'Checked' }).expect(200);
      const claim = await createClaim(claimant, id);
      await as(owner).delete(`/items/${id}`).expect(200);
      await as(owner).get(`/items/${id}`).expect(404);
      await as(admin).get(`/claims/${claim}`).expect(404);
      await as(owner).get('/items/not-an-id').expect(400);
    });

    it('allows only valid status transitions', async () => {
      const id = await createItem(owner);
      const claim = await createClaim(claimant, id);
      await as(owner).patch(`/items/${id}`, { status: 'CLAIMED' }).expect(409);
      await as(owner).patch(`/items/${id}`, { status: 'RESOLVED' }).expect(200);
      expect(await claimStatus(claim)).toBe('REJECTED');
      await as(owner).patch(`/items/${id}`, { status: 'OPEN' }).expect(409);
      await as(other).post('/claims', { itemId: id, description: 'This one is mine.' }).expect(409);
    });

    it('cancels the approved claim when a claimed item is reopened', async () => {
      const id = await createItem(owner);
      const claim = await createClaim(claimant, id);
      await as(owner).patch(`/claims/${claim}`, { status: 'APPROVED' }).expect(200);
      await as(owner).patch(`/items/${id}`, { status: 'OPEN' }).expect(200);
      expect(await claimStatus(claim)).toBe('REJECTED');
    });
  });

  describe('claims', () => {
    it('refuses own items, unknown items and repeated claims', async () => {
      const id = await createItem(owner);
      const body = { itemId: id, description: 'I can describe the notebook.' };
      await as(owner).post('/claims', body).expect(409);
      await as(claimant).post('/claims', { ...body, itemId: missingId }).expect(404);
      await as(claimant).post('/claims', { ...body, description: ' '.repeat(20) }).expect(400);

      const responses = await Promise.all(Array.from({ length: 5 }, () => as(claimant).post('/claims', body)));
      expect(count(responses.map((res) => res.status))).toEqual({ 201: 1, 409: 4 });
    });

    it('shows a claim to the claimant, the item owner and admins only', async () => {
      const id = await createItem(owner);
      const claim = await createClaim(claimant, id);
      const list = async (session: Session) =>
        (await as(session).get('/claims').expect(200)).body.find((c: { _id: string }) => c._id === claim);

      expect((await list(owner)).userId.email).toBe(claimant.email);
      expect((await list(claimant)).itemId.userId.email).toBeUndefined();
      expect(await list(admin)).toBeDefined();
      expect(await list(other)).toBeUndefined();
      await as(other).get(`/claims/${claim}`).expect(403);

      await as(owner).patch(`/claims/${claim}`, { status: 'APPROVED' }).expect(200);
      expect((await list(claimant)).itemId.userId.email).toBe(owner.email);
    });

    it('approves one claim, rejects the others and marks the item claimed', async () => {
      const id = await createItem(owner);
      const claims = [await createClaim(claimant, id), await createClaim(other, id)];
      await as(claimant).patch(`/claims/${claims[0]}`, { status: 'APPROVED' }).expect(403);
      await as(owner).patch(`/claims/${claims[0]}`, { status: 'PENDING' }).expect(400);

      const responses = await Promise.all(
        claims.map((claim) => as(owner).patch(`/claims/${claim}`, { status: 'APPROVED' })),
      );
      expect(count(responses.map((res) => res.status))).toEqual({ 200: 1, 409: 1 });
      const statuses = await Promise.all(claims.map(claimStatus));
      expect(count(statuses)).toEqual({ APPROVED: 1, REJECTED: 1 });
      expect(await itemStatus(id)).toBe('CLAIMED');
    });

    it('keeps the item open after a rejection and the rejection final', async () => {
      const id = await createItem(owner);
      const claim = await createClaim(claimant, id);
      await as(owner).patch(`/claims/${claim}`, { status: 'REJECTED' }).expect(200);
      expect(await itemStatus(id)).toBe('OPEN');
      await as(owner).patch(`/claims/${claim}`, { status: 'APPROVED' }).expect(409);
      await as(claimant).delete(`/claims/${claim}`).expect(409);
    });

    it('lets a claimant withdraw a pending claim', async () => {
      const id = await createItem(owner);
      const claim = await createClaim(claimant, id);
      await as(other).delete(`/claims/${claim}`).expect(403);
      await as(claimant).delete(`/claims/${claim}`).expect(200);
      await createClaim(claimant, id);
    });
  });

  describe('protection', () => {
    it('allows only the configured browser origin', async () => {
      const allowed = await http().get('/').set('Origin', 'http://localhost:5173');
      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      const refused = await http().get('/').set('Origin', 'http://evil.example');
      expect(refused.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('limits login attempts', async () => {
      const attempts = await Promise.all(
        Array.from({ length: 25 }, () =>
          http().post('/auth/login').send({ email: 'nobody@example.com', password }),
        ),
      );
      expect(attempts.some((res) => res.status === 429)).toBe(true);
    });
  });
});
