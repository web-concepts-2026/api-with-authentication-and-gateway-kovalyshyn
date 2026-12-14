import { buildApp } from "./app.js";

const config = {
	authLogin: process.env.AUTH_LOGIN,
	authPassword: process.env.AUTH_PASSWORD,
	jwtSecret: process.env.JWT_SECRET,
	externalApiUrl: process.env.EXTERNAL_API_URL,
	externalApiKey: process.env.EXTERNAL_API_KEY,
};

for (const [k, v] of Object.entries(config)) {
	if (!v && k !== "externalApiKey") {
		console.error(`Missing env variable for ${k}`);
		process.exit(1);
	}
}

const app = buildApp(config);
await app.listen({ port: Number(process.env.PORT) || 3000, host: "0.0.0.0" });
console.log("Server is running on http://localhost:3000");