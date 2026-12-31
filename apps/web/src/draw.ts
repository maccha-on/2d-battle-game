import {
	CELL,
	columns,
	HEIGHT,
	ICE,
	SOIL,
	STEEL,
	WOOD,
	WIDTH,
	TANK,
	TARGET_RADIUS,
	materialAt,
	movingPlatforms,
	solid,
	terrain,
	type Aim,
	type Battle,
	type Point,
	type Tank,
	isAlive,
} from "@game-2d-tank/game-core";

type Ctx = CanvasRenderingContext2D;
export function aimDotCount(power: number) {
	return 1 + Math.max(1, Math.ceil(power * 4));
}

const ink = "#203247";
const colors = [
	"#087bb6",
	"#d84d41",
	"#8b59b1",
	"#228259",
	"#d1731d",
	"#ae4077",
];
export function playerColor(t: Pick<Tank, "team"> | undefined, id: number) {
	return t?.team === "red"
		? "#d84d41"
		: t?.team === "blue"
			? "#087bb6"
			: (colors[id % colors.length] ?? ink);
}
function dot(c: Ctx, x: number, y: number, r: number, color: string) {
	c.beginPath();
	c.arc(x, y, r, 0, Math.PI * 2);
	c.fillStyle = color;
	c.fill();
}
function box(
	c: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number,
	color: string,
	line = 0,
) {
	c.beginPath();
	c.roundRect(x, y, w, h, r);
	c.fillStyle = color;
	c.fill();
	if (line) {
		c.strokeStyle = ink;
		c.lineWidth = line;
		c.stroke();
	}
}
function path(c: Ctx, d: string, color: string, line = 0) {
	const p = new Path2D(d);
	c.fillStyle = color;
	c.fill(p);
	if (line) {
		c.strokeStyle = ink;
		c.lineWidth = line;
		c.stroke(p);
	}
}
function landscape(c: Ctx, b: Battle, original: Uint8Array) {
	const { ground, stage } = b;
	const night = stage === "warp",
		sunset = stage === "sky",
		canyon = stage === "canyon";
	const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(
		0,
		night ? "#1c2354" : sunset ? "#f18185" : canyon ? "#9ed8ee" : "#6bd2fa",
	);
	sky.addColorStop(
		1,
		night ? "#926ac6" : sunset ? "#fff1ad" : canyon ? "#fbd6aa" : "#fffbce",
	);
	c.fillStyle = sky;
	c.fillRect(0, 0, WIDTH, HEIGHT);
	c.save();
	c.scale(WIDTH / 1200, HEIGHT / 740);
	if (night)
		for (let i = 0; i < 160; i++)
			dot(
				c,
				(i * 257) % 1200,
				(i * i * 19) % 740,
				i % 3 === 0 ? 2 : 1,
				"#fbefff",
			);
	dot(c, 908, 92, 67, "#ffffff44");
	dot(c, 908, 92, 49, "#fff5ae");
	if (night) dot(c, 925, 80, 45, "#302d62");
	if (!night)
		for (const [x, y, k] of [
			[55, 92, 1],
			[329, 44, 0.6],
			[728, 135, 0.85],
			[1050, 74, 1.2],
			[484, 152, 0.43],
		] as const) {
			c.save();
			c.translate(x, y);
			c.scale(k, k);
			for (const [a, b, r] of [
				[20, 0, 20],
				[53, -14, 30],
				[90, -6, 24],
				[120, 4, 15],
			] as const)
				dot(c, a, b, r, "#fffdf1");
			box(c, 0, 0, 136, 20, 10, "#fffdf1");
			c.restore();
		}
	if (stage === "meadow") {
		path(
			c,
			"M0 258 Q96 100 177 224 L270 134 Q288 115 304 138 L445 273 L577 189 L752 290 L950 153 L1200 291 V520 H0Z",
			"#88cbd6",
		);
		path(
			c,
			"M235 169 L270 134 Q288 115 304 138 L348 180 L302 165 L288 180 L271 158Z",
			"#ecfcf6",
		);
		path(
			c,
			"M0 233 Q134 156 320 297 Q390 190 571 294 Q682 179 876 276 Q1100 143 1200 219 V520 H0Z",
			"#63b9ac",
		);
		path(
			c,
			"M0 275 Q120 208 310 344 Q487 224 681 338 Q981 214 1200 277 V520 H0Z",
			"#469b89",
		);
		for (let i = 0; i < 65; i++) {
			const x = i * 20,
				y = 290 + 30 * Math.sin(i * 0.25);
			dot(c, x, y, 24 + (i % 5) * 2, "#388b76");
		}
		c.fillStyle = "#78c8c1";
		c.fillRect(0, 380, WIDTH, 140);
		for (let i = 0; i < 40; i++)
			box(c, (i * 113) % WIDTH, 388 + ((i * 37) % 125), 36, 3, 2, "#cef4dc");
		c.fillStyle = "#403557";
		c.fillRect(0, 478, WIDTH, HEIGHT - 478);
		for (let i = 0; i < 42; i++) {
			const x = i * 31;
			path(
				c,
				`M${x} 740 v-${125 + (i % 4) * 14} l18 -36 l25 75 V740Z`,
				"#56466a",
			);
			dot(c, x, 548 + 24 * Math.cos(i * 5), 2, "#ffdb88");
		}
		for (const x of [220, 980]) {
			c.save();
			c.translate(x, 218);
			path(c, "M-18 68L-11 0H11L18 68Z", "#ffedc5", 1);
			path(c, "M-19 0L0 -21L19 0Z", "#e7a685", 1);
			c.rotate(0.38);
			for (let i = 0; i < 4; i++) {
				path(c, "M0 0L-4 -46L8 -48L5 -17Z", "#fffdf0", 1.5);
				c.rotate(Math.PI / 2);
			}
			dot(c, 0, 0, 5, ink);
			c.restore();
		}
	} else if (canyon) {
		path(
			c,
			"M0 290H95L144 212H264L322 321H425L470 368H560L624 228H742L777 302H887L954 188H1062L1114 276H1200V740H0Z",
			"#dca68d",
		);
		path(
			c,
			"M0 363H112L168 282H252L298 340H414L459 438H574L615 368H724L780 425H874L922 303H1050L1104 354H1200V740H0Z",
			"#ebc3a6",
		);
	} else {
		for (let layer = 0; layer < 3; layer++) {
			c.fillStyle = night ? "#21194d66" : "#af52774d";
			c.beginPath();
			c.moveTo(0, HEIGHT);
			for (let i = 0; i <= 30; i++) {
				const x = i * 40,
					y = 360 + layer * 120 + Math.sin(i * 2.2 + layer) * 82;
				c.lineTo(x, y);
				c.lineTo(x + 26, y - 22);
			}
			c.lineTo(1200, 740);
			c.fill();
		}
		if (sunset)
			for (let i = 0; i < 38; i++)
				dot(c, (i * 267) % WIDTH, 700 + Math.sin(i * 3) * 38, 80, "#ffdfb322");
	}
	c.restore();
	c.fillStyle = night ? "#dcd7fb66" : "#fff7e873";
	c.fillRect(0, 0, WIDTH, HEIGHT);
	for (let x = 0; x < WIDTH; x += CELL) {
		let depth = 0;
		for (let y = 0; y < HEIGHT; y += CELL) {
			const cell = (y / CELL) * columns + x / CELL;
			if (!original[cell]) {
				depth = 0;
				continue;
			}
			const layer = depth;
			depth += CELL;
			const material = ground[cell];
			if (!material) continue;
			if (material === WOOD) {
				c.fillStyle =
					layer < 2
						? "#57341f"
						: x % 20 < 2
							? "#774b29"
							: layer < 10
								? "#e9a94e"
								: "#a46632";
				c.fillRect(x, y, CELL, CELL);
				continue;
			}
			if (material === STEEL || material === ICE) {
				c.fillStyle =
					material === STEEL
						? layer < 4
							? "#e1e8ec"
							: (x + y) % 22 < 4
								? "#a4b1c6"
								: "#44546e"
						: layer < 4
							? "#ecfdff"
							: (x + y) % 28 < 6
								? "#d7faff"
								: "#75cce9";
				c.fillRect(x, y, CELL, CELL);
				continue;
			}
			c.fillStyle =
				layer < 2
					? "#284a42"
					: layer < 6
						? "#d6f57e"
						: layer < 14
							? "#8bce4c"
							: layer < 20 + 4 * Math.sin(x * 0.16)
								? "#47934b"
								: layer < 26
									? "#733e34"
									: layer < 65 + 7 * Math.cos(x * 0.05)
										? "#bc7046"
										: "#975338";
			if (night)
				c.fillStyle =
					layer < 6
						? "#a2fcff"
						: layer < 14
							? "#5388ce"
							: layer < 25
								? "#344381"
								: layer < 45
									? "#58549e"
									: "#383763";
			if (sunset)
				c.fillStyle =
					layer < 6
						? "#fff1a3"
						: layer < 16
							? "#ffbd5f"
							: layer < 25
								? "#ad4a58"
								: "#865066";
			if (canyon)
				c.fillStyle =
					layer < 2
						? "#4c3029"
						: layer < 12
							? "#efb673"
							: layer < 26
								? "#9e5d3b"
								: Math.floor((y + 6 * Math.sin(x / 70)) / 24) % 3 === 0
									? "#b87048"
									: "#8f503b";
			c.fillRect(x, y, CELL, CELL);
		}
	}
	for (let i = 0; i < 300; i++) {
		const x = (i * 317) % WIDTH,
			y = 150 + ((i * 61) % 580);
		if (
			solid(ground, x, y - 33) &&
			solid(ground, x, y) &&
			solid(ground, x + 10, y + 6)
		)
			box(
				c,
				x,
				y,
				5 + (i % 8),
				4 + (i % 4),
				3,
				i % 2 ? "#783a3166" : "#ffd18952",
			);
	}
	for (let x = 8; x < WIDTH; x += 23) {
		let y = 0;
		while (y < HEIGHT && !solid(ground, x, y)) y += CELL;
		if (
			!canyon &&
			y < HEIGHT &&
			materialAt(ground, x, y) === SOIL &&
			!solid(original, x, y - CELL) &&
			materialAt(ground, x + 6, y + 6) === SOIL
		) {
			path(
				c,
				`M${x} ${y} l-4 -7 l6 4 l2 -8 l3 11Z`,
				night ? "#a2fcff" : sunset ? "#f69645" : "#68aa48",
			);
			if (x % 3 === 0) dot(c, x, y - 9, 3, "#ffed95");
		}
	}
}

function tank(
	c: Ctx,
	t: Tank,
	id: number,
	active: boolean,
	own: boolean,
	aim?: Aim,
) {
	c.save();
	c.translate(t.x, t.y);
	c.scale(TANK / 46, TANK / 46);
	const color = playerColor(t, id);
	const light = `color-mix(in srgb, ${color}, white 38%)`;
	if (active) {
		path(c, "M-10 -85 H10 L0 -74Z", "#ffce43", 2.5);
	}
	if (own) path(c, "M-7 -96 L0 -103 L7 -96 L0 -89Z", "#fff", 2);
	box(c, -23, -15, 46, 15, 8, ink);
	for (const x of [-15, -5, 5, 15]) dot(c, x, -7, 4, "#adbfca");
	box(c, -23, -24, 46, 12, 6, color, 3);
	box(c, -17, -35, 34, 16, 6, light, 3);
	c.save();
	c.translate(0, -25);
	c.rotate(
		aim
			? Math.atan2(aim.y, aim.x)
			: (t.turretAngle ?? (id ? Math.PI + 0.44 : -0.44)),
	);
	box(c, 8, -5, 33, 10, 3, color, 3);
	box(c, 34, -7, 10, 14, 3, light, 3);
	if (aim) {
		const count = aimDotCount(aim.power);
		for (let j = 0; j < count; j++) dot(c, 53 + j * 10, 0, 3, "#fff");
	}
	c.restore();
	const face =
		t.character === "strayCat"
			? "#8a91aa"
			: t.character === "fox"
				? "#ef9a37"
				: t.character === "dog"
					? "#ebaa63"
					: "#fff4db";
	if (t.character !== "dog")
		path(c, "M-17 -48 L-17 -67 L-4 -58 H5 L17 -67 L17 -48Z", face, 3);
	box(c, -17, -58, 34, 24, 11, face, 3);
	if (t.character === "dog")
		for (const x of [-20, 12]) box(c, x, -59, 9, 18, 5, "#935443", 3);
	for (const x of [-7, 7]) {
		dot(c, x, -47, 2.3, ink);
		dot(c, x * 1.55, -42, 2.5, "#fa9480");
	}
	dot(c, 0, -43, 2, ink);
	box(c, -15, -36, 30, 5, 2, color, 2);
	dot(c, 0, -19, 3, "#fff");
	c.restore();
}

function playerLabels(
	c: Ctx,
	b: Battle,
	scale: number,
	names: readonly string[],
) {
	c.save();
	c.scale(1 / scale, 1 / scale);
	c.font = '700 12px "Noto Sans JP", system-ui, sans-serif';
	c.textAlign = "center";
	c.textBaseline = "top";
	const maxNameWidth = 96;
	const labels = b.tanks.flatMap((t, id) => {
		if (!isAlive(t)) return [];
		const prefix = t.team === "red" ? "赤 " : t.team === "blue" ? "青 " : "";
		const name = prefix + (names[id] ?? "");
		const halfWidth =
			Math.max(56, Math.min(maxNameWidth, c.measureText(name).width)) / 2 + 4;
		return [
			{
				name,
				hp: t.hp,
				maxHp: t.maxHp,
				halfWidth,
				x: Math.max(
					halfWidth,
					Math.min(WIDTH * scale - halfWidth, t.x * scale),
				),
				y: Math.min(HEIGHT * scale - 24, t.y * scale + 5),
			},
		];
	});
	labels.sort((a, b) => a.y - b.y);
	for (const [index, label] of labels.entries()) {
		const prior = labels.slice(0, index);
		const conflicts = (y: number) =>
			prior.some(
				(other) =>
					Math.abs(other.x - label.x) < other.halfWidth + label.halfWidth &&
					Math.abs(other.y - y) < 24,
			);
		if (!conflicts(label.y)) continue;
		for (let offset = 25; offset <= 25 * labels.length; offset += 25) {
			const free = [label.y + offset, label.y - offset].find(
				(y) => y >= 0 && y <= HEIGHT * scale - 24 && !conflicts(y),
			);
			if (free !== undefined) {
				label.y = free;
				break;
			}
		}
	}
	for (const { name, x, y, hp, maxHp } of labels) {
		c.lineWidth = 3;
		c.strokeStyle = ink;
		c.strokeText(name, x, y, maxNameWidth);
		c.fillStyle = "white";
		c.fillText(name, x, y, maxNameWidth);
		box(c, x - 28, y + 15, 56, 6, 3, ink, 1);
		for (let amount = 25; amount < maxHp; amount += 25) {
			c.fillStyle = "#8295a9";
			c.fillRect(x - 28 + (56 * amount) / maxHp, y + 15, 1, 6);
		}
		const ratio = hp / maxHp;
		const width = 56 * ratio;
		if (width > 0)
			box(
				c,
				x - 28,
				y + 15,
				width,
				6,
				3,
				ratio > 0.5 ? "#75e29e" : ratio > 0.2 ? "#ffd06b" : "#ff7769",
			);
	}
	c.restore();
}

export function renderer(
	canvas: HTMLCanvasElement,
	names: readonly string[],
	seat?: number,
) {
	const c = canvas.getContext("2d");
	if (!c) throw new Error("Canvasを初期化できません");
	c.scale(canvas.width / WIDTH, canvas.height / HEIGHT);
	c.lineJoin = "round";
	const bg = document.createElement("canvas");
	bg.width = canvas.width;
	bg.height = canvas.height;
	const g = bg.getContext("2d");
	if (!g) throw new Error("Canvasを初期化できません");
	g.scale(bg.width / WIDTH, bg.height / HEIGHT);
	let last: Uint8Array | undefined;
	let originalStage: Battle["stage"] | undefined;
	let original: Uint8Array;
	const impactTimes = new Map<number, number>();
	let previousId = 0;
	return (b: Battle, aim?: Aim, trail: Point[] = []) => {
		if (originalStage !== b.stage) {
			original = terrain(b.stage);
			originalStage = b.stage;
			last = undefined;
		}
		if (last !== b.ground) {
			landscape(g, b, original);
			last = b.ground;
		}
		c.drawImage(bg, 0, 0, WIDTH, HEIGHT);
		if (b.stage === "meadow") {
			c.save();
			c.strokeStyle = "#ffc660";
			c.lineWidth = 4;
			c.setLineDash([12, 10]);
			c.beginPath();
			for (const edge of [3, WIDTH - 3]) {
				c.moveTo(edge, 320);
				c.lineTo(edge, HEIGHT);
			}
			c.stroke();
			c.restore();
		}
		for (const platform of movingPlatforms(b.stage, b.platformStep)) {
			const { x, y, width, height } = platform;
			box(c, x, y, width, height, 3, "#697890", 2);
			box(c, x + 2, y + 1, width - 4, 4, 1, "#e1e8ec");
			for (let offset = 12; offset < width - 5; offset += 24)
				dot(c, x + offset, y + 11, 2.5, "#dae4ec");
		}
		if (b.water !== undefined) {
			c.fillStyle = "#2871b98c";
			c.fillRect(0, b.water, WIDTH, HEIGHT - b.water);
		}
		if (b.rules && (b.round ?? 0) >= 9) {
			const next = Math.max(0, (b.water ?? HEIGHT) - 38);
			c.save();
			c.strokeStyle = "#87e8ff";
			c.lineWidth = 3;
			c.setLineDash([12, 10]);
			c.beginPath();
			c.moveTo(0, next);
			c.lineTo(WIDTH, next);
			c.stroke();
			c.restore();
		}
		if (b.practice) {
			const { target, last } = b.practice;
			dot(c, target.x, target.y, TARGET_RADIUS, ink);
			dot(c, target.x, target.y, TARGET_RADIUS - 3, "#fff4d9");
			dot(c, target.x, target.y, 13, "#d84d41");
			dot(c, target.x, target.y, 5, "#fff4d9");
			if (last && b.phase !== "flight") {
				const { origin, aim, impact } = last;
				c.save();
				c.globalAlpha = 0.65;
				c.strokeStyle = "#203247";
				c.lineWidth = 3;
				c.setLineDash([7, 5]);
				c.beginPath();
				c.moveTo(origin.x, origin.y);
				c.lineTo(origin.x + aim.x * 74, origin.y + aim.y * 74);
				c.stroke();
				if (impact) {
					c.strokeStyle = ink;
					c.beginPath();
					c.arc(impact.x, impact.y, 13, 0, 2 * Math.PI);
					c.stroke();
				}
				c.restore();
			}
		}
		for (const item of b.items) {
			c.save();
			c.translate(item.x, item.y - 20);
			if (item.kind === "ワープホール") {
				c.shadowColor = "#a600ff";
				c.shadowBlur = 14;
				for (const [r, color] of [
					[23, "#582d99"],
					[20, "#bc8aff"],
					[16, "#3e1168"],
				] as const)
					dot(c, 0, 0, r, color);
				c.strokeStyle = "#f9dcff";
				c.lineWidth = 3;
				c.beginPath();
				for (let i = 0; i < 90; i++)
					c.lineTo(
						Math.cos(i * 0.15) * i * 0.18,
						Math.sin(i * 0.15) * i * 0.18,
					);
				c.stroke();
			} else {
				box(
					c,
					-17,
					-15,
					34,
					32,
					6,
					item.kind === "回復"
						? "#fff"
						: item.kind === "燃料"
							? "#209675"
							: "#db8725",
					3,
				);
				c.fillStyle = item.kind === "回復" ? "#c82935" : "#fff";
				c.textAlign = "center";
				c.font = '700 20px "Noto Sans JP", system-ui, sans-serif';
				c.fillText({ 回復: "＋", 燃料: "油", 特殊弾: "弾" }[item.kind], 0, 8);
			}
			c.restore();
		}
		b.tanks.forEach((t, id) => {
			if (isAlive(t))
				tank(
					c,
					t,
					id,
					id === b.active && b.rules?.mode !== "simultaneous",
					id === seat,
					id === b.active ? aim : undefined,
				);
		});
		trail.forEach((p, i) => {
			dot(c, p.x, p.y, 1 + (3 * i) / trail.length, "#ffffffbb");
		});
		for (const shell of b.shells ?? (b.shell ? [b.shell] : [])) {
			dot(c, shell.x, shell.y, 7, ink);
			dot(c, shell.x - 2, shell.y - 2, 3, "#ffe089");
		}
		const now = performance.now();
		const latestId = b.events?.at(-1)?.id ?? 0;
		if (latestId < previousId) impactTimes.clear();
		for (const event of b.events ?? []) {
			if (event.kind !== "impact") continue;
			if (event.id > previousId || !impactTimes.has(event.id))
				impactTimes.set(event.id, now);
			const progress = (now - (impactTimes.get(event.id) ?? now)) / 530;
			if (progress >= 1) continue;
			const { x, y } = event.point;
			c.save();
			c.globalAlpha = 1 - progress;
			if (event.effect === "warp") {
				c.strokeStyle = "#be78ff";
				c.lineWidth = 7;
				c.beginPath();
				c.arc(x, y, 14 + 48 * progress, 0, 2 * Math.PI);
				c.stroke();
			} else {
				c.translate(x, y);
				const size = 0.75 + progress;
				c.scale(size, size);
				path(
					c,
					"M-53 0 L-26 -14 L-39 -47 L-8 -27 L8 -64 L17 -29 L52 -44 L36 -10 L63 9 L31 14 L27 42 L6 25 L-19 45 L-20 18Z",
					"#ff932d",
					3,
				);
				dot(c, 0, 0, 26, "#ffe333");
				dot(c, 0, 0, 16, "#fff");
			}
			c.restore();
		}
		previousId = latestId;
		for (const id of impactTimes.keys())
			if (!b.events?.some((event) => event.id === id)) impactTimes.delete(id);
		playerLabels(c, b, canvas.clientWidth / WIDTH || 1, names);
	};
}
