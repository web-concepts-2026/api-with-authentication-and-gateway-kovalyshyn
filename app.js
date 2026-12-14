import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPayload, signToken, verifyToken } from "./jwt.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nowSec = () => Math.floor(Date.now() / 1000);

export function buildApp(config) {
	const app = Fastify({logger: false});

	app.register(fastifyStatic, {root: path.join(__dirname, "public")});

	app.post("/auth", async (req, reply) => {
		const { login, password } = req.body ?? {};
		if (login === config.authLogin && password === config.authPassword) {
			const token = signToken(createPayload(login, nowSec()), config.jwtSecret);
			return { token };
		}
		return reply.code(401).send({error: "Invalid credentials"});
	});

	app.addHook("onRequest", async (req, reply) => {
		const pathname = req.url.split("?")[0];
		if (pathname !== "/api" && !pathname.startsWith("/api/")) {
			return;
		}

		const header = req.headers.authorization;
		if (!header) {
			return reply.code(401).send({ error: "Missing Authorization header"});
		}

		const [scheme, token, ...rest] = header.split(" ");
		if (scheme !== "Bearer" || !token || rest.length) {
			return reply.code(401).send({error: "Authorization must be Bearer <token>"});
		}

		const result = verifyToken(token, config.jwtSecret, nowSec());
		if (!result.valid) {
			return reply.code(401).send({error: `Invalid token: ${result.reason}`});
		}
		req.user = result.payload;
	});

	app.get("/api/products", async (req, reply) => {
		const url = new URL(`${config.externalApiUrl}/api/products`);
		for (const key of ["page", "limit", "search"]) {
			if (req.query[key] !== undefined) {
				url.searchParams.set(key, req.query[key]);
			}
		}

		const headers = {};
		if (config.externalApiKey) {
			headers.Authorization = `Bearer ${config.externalApiKey}`;
		}

		try {
			const upstream = await fetch(url, {
				headers,
				signal: AbortSignal.timeout(5000),
			});
			if (!upstream.ok) {
				return reply
					.code(502)
					.send({error: "External API error", upstreamStatus: upstream.status});
			}
			return await upstream.json();
		}
		catch {
			return reply.code(502).send({error: "External API unavailable"});
		}
	});

	return app;
}
