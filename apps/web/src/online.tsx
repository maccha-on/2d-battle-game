import { useEffect, useRef, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import {
	characters,
	maps,
	type Character,
	type Stage,
} from "@game-2d-tank/game-core";
import type {
	Settings,
	PrivatePreview,
	Battle,
	BattleFrame,
	ClientEvents,
	RoomView,
	ServerEvents,
} from "@game-2d-tank/game-core";
const animalIcons = { cat: "🐱", dog: "🐶", fox: "🦊", strayCat: "🐈" };
const animalTraits = {
	cat: "毎ターン燃料が20多くなります",
	dog: "掘削弾を1発持って始めます",
	fox: "地雷を2個持って始めます",
	strayCat: "HPと攻撃力が20%高く、毎ターンの燃料が40少なくなります",
};

export type MatchConnection = {
	socket: Socket<ServerEvents, ClientEvents>;
	initial: BattleFrame & { ground: NonNullable<BattleFrame["ground"]> };
	latest: BattleFrame & { ground: NonNullable<BattleFrame["ground"]> };
	receivedAt: number;
	preview?: PrivatePreview;
	playerId: string;
};

export function unpackFrame(
	frame: BattleFrame,
	previous: Uint8Array = new Uint8Array(),
): Battle {
	return {
		...frame.state,
		seed: 0,
		ground: frame.ground ? new Uint8Array(frame.ground) : previous,
		tanks: frame.state.tanks.map((tank) => ({
			...tank,
			ammo: tank.ammo.map((n) => n ?? Infinity),
		})),
	};
}

export function OnlineLobby({
	back,
	renderMatch,
}: {
	back: () => void;
	renderMatch: (connection: MatchConnection, controls: ReactNode) => ReactNode;
}) {
	const [socket] = useState<MatchConnection["socket"]>(() =>
		io({ autoConnect: false, reconnection: false }),
	);
	const [connection, setConnection] = useState<"connecting" | "ready" | "lost">(
		"connecting",
	);
	const [room, setRoom] = useState<RoomView>();
	const [live, setLive] = useState<MatchConnection>();
	const liveRef = useRef<MatchConnection>(undefined);
	const [name, setName] = useState("");
	const [rooms, setRooms] = useState<RoomView[]>([]);
	const [selectedRoom, setSelectedRoom] = useState(1);
	const [message, setMessage] = useState("");
	const [pending, setPending] = useState(false);
	useEffect(() => {
		const onConnect = () => {
			setConnection("ready");
			setMessage("");
		};
		const onLost = () => {
			setConnection("lost");
			setRoom(undefined);
			liveRef.current = undefined;
			setLive(undefined);
			setPending(false);
			setMessage("接続が切れました。再接続して入室し直せます。");
		};
		const onRoom = (next: RoomView) => {
			setRoom(next);
			setMessage("");
			if (next.phase === "waiting") {
				liveRef.current = undefined;
				setLive(undefined);
			}
		};
		const onBattle = (frame: BattleFrame) => {
			const playerId = socket.id;
			const previous = liveRef.current;
			if (previous && previous.initial.match === frame.match) {
				previous.latest = {
					...frame,
					ground: frame.ground ?? previous.latest.ground,
				};
				previous.receivedAt = performance.now();
			} else if (playerId && frame.ground) {
				const initial = { ...frame, ground: frame.ground };
				const match = {
					socket,
					initial,
					latest: initial,
					playerId,
					receivedAt: performance.now(),
				};
				liveRef.current = match;
				setLive(match);
			}
		};
		socket.on("connect", onConnect);
		socket.on("disconnect", onLost);
		socket.on("connect_error", onLost);
		const onPreview = (preview: PrivatePreview) => {
			const live = liveRef.current;
			if (live?.initial.match === preview.match) live.preview = preview;
		};
		socket.on("rooms", setRooms);
		socket.on("preview", onPreview);
		socket.on("room", onRoom);
		socket.on("battle", onBattle);
		socket.connect();
		return () => {
			socket.off("connect", onConnect);
			socket.off("disconnect", onLost);
			socket.off("connect_error", onLost);
			socket.off("rooms", setRooms);
			socket.off("preview", onPreview);
			socket.off("room", onRoom);
			socket.off("battle", onBattle);
			socket.disconnect();
		};
	}, [socket]);

	function complete(error: Error | null, response?: { error?: string }) {
		setPending(false);
		setMessage(
			error
				? "サーバーから応答がありません。接続を確認してください。"
				: (response?.error ?? ""),
		);
	}

	function manage(event: "start" | "leave" | "forfeit" | "waiting") {
		if (!socket.connected || pending) return;
		if (
			room?.phase === "playing" &&
			(event === "forfeit" || event === "leave") &&
			!window.confirm(
				event === "forfeit"
					? "この試合をギブアップしますか？"
					: "対戦中の部屋から退室しますか？",
			)
		)
			return;
		setPending(true);
		socket.timeout(5000).emit(event, (error, response) => {
			complete(error, response);
			if (!error && !response?.error && event === "leave") {
				setRoom(undefined);
				liveRef.current = undefined;
				setLive(undefined);
			}
		});
	}

	const host = Boolean(room?.players[0] && room.players[0].id === socket.id);
	const ready = Boolean(
		room &&
			room.players.length >= 2 &&
			!pending &&
			(room.settings.format === "solo" || room.players.length % 2 === 0),
	);
	function configure(changes: Partial<Settings>) {
		if (room)
			socket
				.timeout(5000)
				.emit("settings", { ...room.settings, ...changes }, complete);
	}
	const chosen = rooms.find((option) => option.id === selectedRoom);
	const blocked =
		chosen?.phase === "playing" || (chosen?.players.length ?? 0) >= 6;
	const blockedReason =
		chosen?.phase === "playing" ? "対戦中です" : blocked ? "満室です" : "";
	const animal =
		room?.players.find((p) => p.id === socket.id)?.character ?? "cat";
	if (live && room && room.phase !== "waiting") {
		return renderMatch(
			live,
			<>
				{room.phase === "result" && (
					<>
						<button
							type="button"
							disabled={!host || !ready}
							onClick={() => manage("start")}
						>
							再戦
						</button>
						{host && (
							<button
								type="button"
								disabled={pending}
								onClick={() => manage("waiting")}
							>
								待機室へ戻る
							</button>
						)}
						{host &&
							room.players.length >= 2 &&
							room.settings.format === "team" &&
							room.players.length % 2 !== 0 && (
								<span role="status">チーム戦は偶数人数で開始できます。</span>
							)}
					</>
				)}
				{room.phase === "playing" && (
					<button
						type="button"
						disabled={pending}
						onClick={() => manage("forfeit")}
					>
						ギブアップ
					</button>
				)}
				<button
					type="button"
					disabled={pending}
					onClick={() => manage("leave")}
				>
					退室
				</button>
				{message && <span role="status">{message}</span>}
			</>,
		);
	}

	return (
		<main className="online-lobby">
			<header>
				<h1>
					<img src="/cat-mark.svg" alt="" />
					オンライン対戦
				</h1>
				<button type="button" onClick={back}>
					ゲーム画面へ戻る
				</button>
			</header>
			<section className="lobby-card">
				{room ? (
					<>
						<h2>部屋 {room.id}　待機室</h2>
						<p role="status">
							{room.settings.format === "team" && room.players.length % 2 === 1
								? "チーム戦は偶数人数で開始できます。"
								: ready
									? host
										? "対戦を開始できます。"
										: "ホストの開始を待っています。"
									: "参加者を待っています。"}
						</p>
						<div className="lobby-controls lobby-options">
							<label>
								動物{" "}
								<select
									aria-label="動物"
									value={animal}
									onChange={(e) =>
										socket
											.timeout(5000)
											.emit("character", e.target.value as Character, complete)
									}
								>
									{Object.entries(characters).map(([id, label]) => (
										<option key={id} value={id}>
											{label}
										</option>
									))}
								</select>
							</label>
							<label>
								形式{" "}
								<select
									aria-label="形式"
									value={room.settings.format}
									disabled={!host}
									onChange={(e) =>
										configure({ format: e.target.value as Settings["format"] })
									}
								>
									<option value="solo">個人戦</option>
									<option value="team">赤青チーム戦</option>
								</select>
							</label>
							<label>
								進行{" "}
								<select
									aria-label="進行"
									value={room.settings.mode}
									disabled={!host}
									onChange={(e) =>
										configure({ mode: e.target.value as Settings["mode"] })
									}
								>
									<option value="sequential">順番制</option>
									<option value="simultaneous">同時操作</option>
								</select>
							</label>
							<label>
								マップ{" "}
								<select
									aria-label="マップ"
									value={room.settings.stage}
									disabled={!host}
									onChange={(e) =>
										configure({ stage: e.target.value as Stage })
									}
								>
									{Object.entries(maps).map(([id, map]) => (
										<option key={id} value={id}>
											{map.name}
										</option>
									))}
								</select>
							</label>
						</div>
						<p>
							{animalIcons[animal]} {animalTraits[animal]}
						</p>
						<ol>
							{room.players.map((player, index) => (
								<li key={player.id}>
									<strong>{player.name}</strong>
									<span>
										{animalIcons[player.character]}{" "}
										{characters[player.character]}
									</span>
									{index === 0 && <span>ホスト</span>}
									{player.id === socket.id && <span>あなた</span>}
								</li>
							))}
						</ol>
						<div className="lobby-controls">
							<button
								type="button"
								disabled={!host || !ready}
								onClick={() => manage("start")}
							>
								対戦開始
							</button>
							<button
								type="button"
								disabled={pending}
								onClick={() => manage("leave")}
							>
								退室
							</button>
						</div>
					</>
				) : (
					<>
						<p>名前と部屋を選んで入室できます。</p>
						<form
							className="lobby-controls"
							onSubmit={(event) => {
								event.preventDefault();
								if (
									connection !== "ready" ||
									pending ||
									!name.trim() ||
									blocked
								)
									return;
								setPending(true);
								socket.timeout(5000).emit("join", name, selectedRoom, complete);
							}}
						>
							<label>
								名前{" "}
								<input
									value={name}
									onChange={(event) => setName(event.target.value)}
									maxLength={24}
									required
								/>
							</label>
							<fieldset className="room-choices">
								<legend>部屋</legend>
								{rooms.map((r) => (
									<button
										key={r.id}
										type="button"
										aria-pressed={r.id === selectedRoom}
										onClick={() => setSelectedRoom(r.id)}
									>
										{r.id}番　{r.players.length}/6
										<span>
											{r.phase === "playing"
												? "対戦中"
												: r.players.length >= 6
													? "満室"
													: "入室可"}
										</span>
									</button>
								))}
							</fieldset>
							<button
								type="submit"
								disabled={
									connection !== "ready" || pending || !name.trim() || blocked
								}
							>
								入室
							</button>
						</form>
						{blockedReason && <p role="status">{blockedReason}</p>}
						{chosen?.players.length ? (
							<p>入室者　{chosen.players.map((p) => p.name).join("、")}</p>
						) : null}
						{connection === "connecting" && (
							<p role="status">サーバーに接続しています。</p>
						)}
						{connection === "lost" && (
							<button
								type="button"
								onClick={() => {
									setConnection("connecting");
									socket.connect();
								}}
							>
								再接続
							</button>
						)}
					</>
				)}
				{message && <p role="status">{message}</p>}
			</section>
		</main>
	);
}
