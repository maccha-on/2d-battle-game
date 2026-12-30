import { createServer } from "node:http";
import { io, type Socket } from "socket.io-client";
import { expect, it, vi } from "vitest";
import type {
	BattleFrame,
	ClientEvents,
	Input,
	JoinedRoomView,
	RoomView,
	ServerEvents,
} from "@game-2d-tank/game-core";
import { attachOnline } from "../../server/src/online";

type Client = Socket<ServerEvents, ClientEvents>;

it("名前だけで入室し、2人で手番、地形同期、切断、再戦を共有する", async () => {
	const server = createServer();
	const service = attachOnline(server);
	const clients: Client[] = [];
	const clock = vi.spyOn(Date, "now");
	try {
		await new Promise<void>((resolve, reject) => {
			server.once("error", reject);
			server.listen(0, "127.0.0.1", resolve);
		});
		const address = server.address();
		if (!address || typeof address === "string")
			throw new Error("ポートがありません");
		async function client() {
			const socket: Client = io(
				`http://127.0.0.1:${typeof address === "object" ? address.port : 0}`,
				{
					autoConnect: false,
					reconnection: false,
					transports: ["websocket"],
				},
			);
			clients.push(socket);
			const frames: BattleFrame[] = [];
			const rooms: JoinedRoomView[] = [];
			const lobby: RoomView[][] = [];
			socket.on("battle", (frame) => frames.push(frame));
			socket.on("room", (room) => rooms.push(room));
			socket.on("rooms", (views) => lobby.push(views));
			await new Promise<void>((resolve, reject) => {
				socket.once("connect", resolve);
				socket.once("connect_error", reject);
				socket.connect();
			});
			return { socket, frames, rooms, lobby };
		}
		const host = await client();
		expect(host.socket.io.engine.transport).toMatchObject({
			name: "websocket",
			ws: { extensions: "permessage-deflate" },
		});
		const guest = await client();
		const outsider = await client();
		expect(
			await host.socket.timeout(1000).emitWithAck("join", "　アオ　", 1),
		).toEqual({});
		expect(
			(await guest.socket.timeout(1000).emitWithAck("join", "アオ", 1)).error,
		).toContain("同じ名前");
		expect(
			await guest.socket.timeout(1000).emitWithAck("join", "アカ", 1),
		).toEqual({});
		expect(
			await host.socket.timeout(1000).emitWithAck("character", "fox"),
		).toEqual({});
		const roster = [
			{ id: host.socket.id, name: "アオ" },
			{ id: guest.socket.id, name: "アカ" },
		];
		await vi.waitFor(() => {
			expect(host.rooms.at(-1)).toMatchObject({ character: "fox" });
			expect(guest.rooms.at(-1)).toMatchObject({ character: "dog" });
			expect(guest.rooms.at(-1)?.players).toEqual(roster);
			expect(
				outsider.lobby.at(-1)?.find((room) => room.id === 1)?.players,
			).toEqual(roster);
		});
		expect(
			await host.socket.timeout(1000).emitWithAck("character", "cat"),
		).toEqual({});
		expect(
			(await guest.socket.timeout(1000).emitWithAck("start")).error,
		).toContain("ホスト");
		expect(
			await outsider.socket.timeout(1000).emitWithAck("join", "ミドリ", 2),
		).toEqual({});
		expect(await host.socket.timeout(1000).emitWithAck("start")).toEqual({});
		const initial = await vi.waitFor(() => {
			const frame = host.frames[0];
			if (!frame?.ground || !guest.frames[0]?.ground)
				throw new Error("開始時の地形を待っています");
			return frame;
		});
		expect(initial.players.map((player) => player.name).sort()).toEqual([
			"アオ",
			"アカ",
		]);
		expect(outsider.frames).toHaveLength(0);
		const first = initial.players[0]?.id === host.socket.id ? host : guest;
		const second = first === host ? guest : host;
		const move: Input = {
			match: initial.match,
			turn: initial.state.turn,
			sequence: 1,
			action: { kind: "move", direction: 1 },
		};
		expect(
			(await second.socket.timeout(1000).emitWithAck("input", move)).error,
		).toBeTruthy();
		expect(await first.socket.timeout(1000).emitWithAck("input", move)).toEqual(
			{},
		);
		await vi.waitFor(() =>
			expect(guest.frames.at(-1)?.state.travel).toBeGreaterThan(0),
		);
		const shot: Input = {
			...move,
			sequence: 2,
			action: { kind: "fire", aim: { x: 0, y: 1, power: 0.6 } },
		};
		expect(await first.socket.timeout(1000).emitWithAck("input", shot)).toEqual(
			{},
		);
		expect(
			(await first.socket.timeout(1000).emitWithAck("input", shot)).error,
		).toBeTruthy();
		const next = await vi.waitFor(
			() => {
				const a = host.frames.find((frame) => frame.state.turn === 2);
				const b = guest.frames.find((frame) => frame.state.turn === 2);
				if (!a?.ground || !b?.ground)
					throw new Error("手番終了時の地形を待っています");
				expect(
					Buffer.from(a.ground as Uint8Array).equals(
						Buffer.from(b.ground as Uint8Array),
					),
				).toBe(true);
				expect(
					Buffer.from(a.ground as Uint8Array).equals(
						Buffer.from(initial.ground as Uint8Array),
					),
				).toBe(false);
				return b;
			},
			{ timeout: 4000 },
		);
		expect(next.state.active).toBe(1);
		expect(
			(await guest.socket.timeout(1000).emitWithAck("input", move)).error,
		).toBeTruthy();

		expect(
			(await outsider.socket.timeout(1000).emitWithAck("start")).error,
		).toBeTruthy();
		await outsider.socket.timeout(1000).emitWithAck("leave");
		const future = Date.now() + 21_000;
		clock.mockReturnValue(future);
		await vi.waitFor(() => expect(guest.frames.at(-1)?.state.turn).toBe(3));
		host.socket.disconnect();
		await vi.waitFor(() =>
			expect(guest.frames.at(-1)?.result).toMatchObject({
				winnerId: guest.socket.id,
				reason: "disconnect",
				players: expect.arrayContaining([
					expect.objectContaining({ id: guest.socket.id, wins: 1 }),
					expect.objectContaining({
						name: "アオ",
						elimination: "disconnect",
						wins: 0,
					}),
				]),
			}),
		);
		await vi.waitFor(() =>
			expect(guest.rooms.at(-1)?.players[0]?.id).toBe(guest.socket.id),
		);
		expect(
			await outsider.socket.timeout(1000).emitWithAck("join", "ミドリ", 1),
		).toEqual({});
		expect(await guest.socket.timeout(1000).emitWithAck("start")).toEqual({});
		await vi.waitFor(() =>
			expect(outsider.frames[0]?.match).toBeGreaterThan(initial.match),
		);
		expect(
			(await guest.socket.timeout(1000).emitWithAck("input", move)).error,
		).toBeTruthy();
		expect(await outsider.socket.timeout(1000).emitWithAck("forfeit")).toEqual(
			{},
		);
		await vi.waitFor(() =>
			expect(guest.frames.at(-1)?.result).toMatchObject({
				reason: "forfeit",
				players: expect.arrayContaining([
					expect.objectContaining({ id: guest.socket.id, wins: 2 }),
				]),
			}),
		);
		expect(await guest.socket.timeout(1000).emitWithAck("waiting")).toEqual({});
		await vi.waitFor(() => expect(guest.rooms.at(-1)?.phase).toBe("waiting"));
		expect(await guest.socket.timeout(1000).emitWithAck("start")).toEqual({});
		await vi.waitFor(() => expect(guest.frames.at(-1)?.result).toBeUndefined());
	} finally {
		clock.mockRestore();
		for (const socket of clients) socket.disconnect();
		await service.close();
	}
}, 10_000);
