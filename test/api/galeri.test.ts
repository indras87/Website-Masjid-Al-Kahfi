import assert from 'node:assert/strict';
import { test, after, beforeEach } from 'node:test';
import { GET, POST } from '../../app/api/galeri/route';
import { DELETE, PUT } from '../../app/api/galeri/[id]/route';
import { reset, closeDb, galeri, db, user } from '../helpers/db';
import { auth } from '../../lib/auth';
import { call } from '../helpers/request';

// Control the session returned by auth.api.getSession (headers() is stubbed globally).
let currentSession: any = null;
(auth.api as any).getSession = async () => currentSession;

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=300',
  'https://images.unsplash.com/photo-1576402187878-974f70c890a5?auto=format&fit=crop&q=80&w=300',
  'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=300',
];

after(closeDb);
beforeEach(async () => {
  currentSession = { user: { id: 'g1', name: 'Editor' } };
  await reset(galeri, user);
  await db.insert(user).values({ id: 'g1', email: 'editor.galeri@test.local', name: 'Editor', role: 'admin' });
});

test('GET /api/galeri empty -> 200 []', async () => {
  const { status, body } = await call(GET);
  assert.equal(status, 200);
  assert.deepEqual(body, []);
});

test('GET /api/galeri newest first (id DESC)', async () => {
  await db.insert(galeri).values({ title: 'A', img: 'x' });
  await db.insert(galeri).values({ title: 'B', img: 'x' });
  const { body } = await call(GET);
  assert.equal(body[0].title, 'B');
});

test('POST /api/galeri missing title -> 400', async () => {
  const { status } = await call(POST, { method: 'POST', body: {} });
  assert.equal(status, 400);
});

test('POST /api/galeri with img -> 201 stored as given', async () => {
  const { status, body } = await call(POST, { method: 'POST', body: { title: 'G', img: 'https://example.com/x.png' } });
  assert.equal(status, 201);
  assert.equal(body.img, 'https://example.com/x.png');
});

test('POST /api/galeri without img -> 201 uses a default image', async () => {
  const { status, body } = await call(POST, { method: 'POST', body: { title: 'G' } });
  assert.equal(status, 201);
  assert.ok(DEFAULT_IMAGES.includes(body.img));
});

test('DELETE /api/galeri/[id] existing -> 200', async () => {
  const [{ id }] = await db.insert(galeri).values({ title: 'Del', img: 'x' }).returning();
  const { status } = await call(DELETE, { method: 'DELETE', params: { id: String(id) } });
  assert.equal(status, 200);
  assert.equal((await db.select().from(galeri)).length, 0);
});

test('DELETE /api/galeri/[id] non-numeric -> 400', async () => {
  const { status } = await call(DELETE, { method: 'DELETE', params: { id: 'abc' } });
  assert.equal(status, 400);
});

test('DELETE /api/galeri/[id] missing -> 404', async () => {
  const { status } = await call(DELETE, { method: 'DELETE', params: { id: '999999' } });
  assert.equal(status, 404);
});

test('POST /api/galeri without session -> 401', async () => {
  currentSession = null;
  const { status, body } = await call(POST, { method: 'POST', body: { title: 'G' } });
  assert.equal(status, 401);
  assert.equal(body.error, 'Unauthorized');
});

test('DELETE /api/galeri/[id] without session -> 401', async () => {
  currentSession = null;
  const { status } = await call(DELETE, { method: 'DELETE', params: { id: '1' } });
  assert.equal(status, 401);
});

test('PUT /api/galeri/[id] updates title, keeps img when not sent', async () => {
  const [{ id }] = await db.insert(galeri).values({ title: 'Lama', img: 'https://example.com/a.png' }).returning();
  const { status, body } = await call(PUT, { method: 'PUT', params: { id: String(id) }, body: { title: '  Baru  ' } });
  assert.equal(status, 200);
  assert.equal(body.title, 'Baru');
  assert.equal(body.img, 'https://example.com/a.png');
  assert.equal(body.updatedById, 'g1');
});

test('PUT /api/galeri/[id] replaces img when sent', async () => {
  const [{ id }] = await db.insert(galeri).values({ title: 'T', img: 'https://example.com/a.png' }).returning();
  const { body } = await call(PUT, { method: 'PUT', params: { id: String(id) }, body: { title: 'T', img: '/uploads/b.png' } });
  assert.equal(body.img, '/uploads/b.png');
});

test('PUT /api/galeri/[id] blank title -> 400', async () => {
  const [{ id }] = await db.insert(galeri).values({ title: 'T', img: 'x' }).returning();
  const { status } = await call(PUT, { method: 'PUT', params: { id: String(id) }, body: { title: '   ' } });
  assert.equal(status, 400);
});

test('PUT /api/galeri/[id] non-numeric -> 400, missing -> 404, no session -> 401', async () => {
  assert.equal((await call(PUT, { method: 'PUT', params: { id: 'abc' }, body: { title: 'T' } })).status, 400);
  assert.equal((await call(PUT, { method: 'PUT', params: { id: '999999' }, body: { title: 'T' } })).status, 404);
  currentSession = null;
  assert.equal((await call(PUT, { method: 'PUT', params: { id: '1' }, body: { title: 'T' } })).status, 401);
});
