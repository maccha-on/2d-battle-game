import express from "express";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { BASE_FUEL, movementRange } from "@game-2d-tank/game-core";
import { attachOnline } from "./online.ts";

const port = process.env.PORT ?? "3000";
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
	throw new Error("PORTには1〜65535の整数を指定してください");
}

const app = express();
app.get("/api/health", (_req, res) => {
	res.json({ status: "ok", baseRange: movementRange(BASE_FUEL) });
});
app.use(express.static(resolve(import.meta.dirname, "../../web/dist")));

const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
const server = createServer(app);
attachOnline(server);
server.on("error", (error) => {
	console.error("サーバーを起動できません。", error.message);
	process.exitCode = 1;
});
server.listen(Number(port), host, () => {
	console.log(`Server: http://${host}:${port}`);
});
