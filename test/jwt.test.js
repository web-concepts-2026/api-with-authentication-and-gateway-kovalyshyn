import { test } from "node:test";
import assert from "node:assert/strict";
import { createPayload, signToken, verifyToken } from "../jwt.js";

const SECRET = "test-secret";
const NOW = 1700000000;

test("createPayload sets iat and exp = iat + 15", () => {
	const p = createPayload("admin", NOW);
	assert.deepEqual(p, { login: "admin", iat: NOW, exp: NOW + 900 });
});

test("signToken returnns 3 parts and verifyToken approves token", () => {
	const token = signToken(createPayload("admin", NOW), SECRET);
	assert.equal(token.split(".").length, 3);
	const r = verifyToken(token, SECRET, NOW + 10);
	assert.equal(r.valid, true);
	assert.equal(r.payload.login, "admin");
});

test("signToken is determined", () => {
	const p = createPayload("admin", NOW);
	assert.equal(signToken(p, SECRET), signToken(p, SECRET));
});

test("Wrong secret returns bad_signature", () => {
	const token = signToken(createPayload("admin", NOW), SECRET);
	assert.deepEqual(verifyToken(token, "other", NOW), { valid: false, reason: "bad_signature" });
});

test("Changed payload returns bad_signature", () => {
	const token = signToken(createPayload("admin", NOW), SECRET);
	const [h, , s] = token.split(".");
	const forged = Buffer.from(
		JSON.stringify({ login: "hacker", iat: NOW, exp: NOW + 9999 })
	).toString("base64url");

	assert.equal(verifyToken(`${h}.${forged}.${s}`, SECRET, NOW).reason, "bad_signature");
});

test("Expired token returns expired (also at the exact exp boundary)", () => {
	const token = signToken(createPayload("admin", NOW), SECRET);
	assert.equal(verifyToken(token, SECRET, NOW + 900).reason, "expired");
	assert.equal(verifyToken(token, SECRET, NOW + 899).valid, true);
});

test("wrong jwt returns malformed", () => {
	for (const bad of ["", "abc", "a.b", "a.b.c", "...", undefined, null, 123]) {
		assert.equal(verifyToken(bad, SECRET, NOW).valid, false);
	}
});