import { createHmac, timingSafeEqual } from "node:crypto";

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");

function sign(data, secret) {
	return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createPayload(login, nowInSeconds, ttlSeconds=15*60) {
	return { login, iat: nowInSeconds, exp: nowInSeconds + ttlSeconds }; 
}

export function signToken(payload, secret) {
	const header = { alg: "HS256", typ: "JWT"};
	const data = `${b64url(header)}.${b64url(payload)}`;
	return `${data}.${sign(data, secret)}`;
}

export function verifyToken(token, secret, nowInSeconds) {
	if (typeof token !== "string") {
		return {valid: false, reason: "malformed"};
	}

	const parts = token.split(".");
	if (parts.length !== 3 || parts.some((p) => p === "")) {
		return {valid: false, reason: "malformed"};
	}
	const [h, p, s] = parts;
	
	let header, payload;
	try {
		header = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
		payload = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
	}
	catch {
		return {valid: false, reason: "malformed"};
	}
	if (header?.alg !== "HS256") {
		return {valid: false, reason: "bad_alg"};
	}

	const expected = Buffer.from(sign(`${h}.${p}`, secret));
	const actual = Buffer.from(s);
	if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
		return {valid: false, reason: "bad_signature"};
	}

	if (typeof payload?.exp !== "number" || nowInSeconds >= payload.exp) {
		return {valid: false, reason: "expired"};
	}

	return {valid: true, payload};
}