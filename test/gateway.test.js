import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../app.js";
import { createPayload, signToken } from "../jwt.js";

const config = {
	authLogin: "admin",
	authPassword: "pass",
	jwtSecret: "test-secret",
	externalApiUrl: "https://external.test",
	externalApiKey: "SECRET_KEY",
};

const now = () => Math.floor(Date.now() / 1000);
const validToken = () => signToken(createPayload("admin", now()), config.jwtSecret);
const auth = () => ({ authorization: `Bearer ${validToken()}` });

let app;
beforeEach(() => { app = buildApp(config); });

test("without token returns 401 and API is not called", async (t) => {
	const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
	const res = await app.inject({ method: "GET", url: "/api/products" });
	assert.equal(res.statusCode, 401);
	assert.equal(fetchMock.mock.callCount(), 0);
});

test("not Bearer returns 401", async () => {
	for (const authorization of ["Basic abc", "Bearer", "Bearer a.b.c", "Bearer xxx"]) {
		const res = await app.inject({ method: "GET", url: "/api/products", headers: { authorization} });
		assert.equal(res.statusCode, 401);
	}
});

test('outdated token returns 401', async () => {
  const old = signToken(createPayload('admin', now() - 3600), config.jwtSecret);
  const res = await app.inject({ method: 'GET', url: '/api/products', headers: { authorization: `Bearer ${old}` } });
  assert.equal(res.statusCode, 401);
});

test('valid token returns 200', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify({ items: [1, 2, 3] }), { status: 200 }));

  const res = await app.inject({ method: 'GET', url: '/api/products?page=2&limit=5&search=abc', headers: auth() });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { items: [1, 2, 3] });
  assert.equal(fetchMock.mock.callCount(), 1);

  const calledUrl = new URL(String(fetchMock.mock.calls[0].arguments[0]));
  assert.equal(calledUrl.origin, 'https://external.test');
  assert.equal(calledUrl.searchParams.get('page'), '2');
  assert.equal(calledUrl.searchParams.get('limit'), '5');
  assert.equal(calledUrl.searchParams.get('search'), 'abc');
});

test('API retured 500, gateway returns 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('boom', { status: 500 }));
  const res = await app.inject({ method: 'GET', url: '/api/products', headers: auth() });
  assert.equal(res.statusCode, 502);
  assert.ok(res.json().error);
});

test('fetch returned error, gateway returns 502, server is launched', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('network down'); });
  const res = await app.inject({ method: 'GET', url: '/api/products', headers: auth() });
  assert.equal(res.statusCode, 502);
});

test('API key is not in response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{"ok":true}', { status: 200 }));
  const res = await app.inject({ method: 'GET', url: '/api/products', headers: auth() });
  assert.ok(!res.body.includes('SECRET_KEY'));
});

test('POST /auth: correct data returns 200 and token, incorrect returns 401', async () => {
  const ok = await app.inject({ method: 'POST', url: '/auth', payload: { login: 'admin', password: 'pass' } });
  assert.equal(ok.statusCode, 200);
  assert.ok(ok.json().token);

  const bad = await app.inject({ method: 'POST', url: '/auth', payload: { login: 'admin', password: 'x' } });
  assert.equal(bad.statusCode, 401);
});