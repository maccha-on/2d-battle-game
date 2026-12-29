import {
	CELL,
	HEIGHT,
	WIDTH,
	TANK,
	TARGET_RADIUS,
	solid,
	type Aim,
	type Battle,
	type Point,
	type Tank,
	isAlive,
} from "@game-2d-tank/game-core";

type Ctx = CanvasRenderingContext2D;
const ink = "#203247";
export const colors = ["#087bb6", "#d84d41"];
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
function landscape(c: Ctx, b: Battle) {
	const { ground, stage } = b;
	const night = stage === "warp",
		sunset = stage === "sky";
	const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(0, night ? "#1c2354" : sunset ? "#f18185" : "#6bd2fa");
	sky.addColorStop(1, night ? "#926ac6" : sunset ? "#fff1ad" : "#fffbce");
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
			c.translate(x, 312);
			path(c, "M-18 68L-11 0H11L18 68Z", "#ffedc5", 2);
			path(c, "M-19 0L0 -21L19 0Z", "#d87552", 2);
			c.rotate(0.38);
			for (let i = 0; i < 4; i++) {
				path(c, "M0 0L-4 -46L8 -48L5 -17Z", "#fffdf0", 1.5);
				c.rotate(Math.PI / 2);
			}
			dot(c, 0, 0, 5, ink);
			c.restore();
		}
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
			if (!solid(ground, x, y)) {
				depth = 0;
				continue;
			}
			c.fillStyle =
				depth < 2
					? "#284a42"
					: depth < 6
						? "#d6f57e"
						: depth < 14
							? "#8bce4c"
							: depth < 20 + 4 * Math.sin(x * 0.16)
								? "#47934b"
								: depth < 26
									? "#733e34"
									: depth < 65 + 7 * Math.cos(x * 0.05)
										? "#bc7046"
										: "#975338";
			if (night)
				c.fillStyle =
					depth < 6
						? "#a2fcff"
						: depth < 14
							? "#5388ce"
							: depth < 25
								? "#344381"
								: depth < 45
									? "#58549e"
									: "#383763";
			if (sunset)
				c.fillStyle =
					depth < 6
						? "#fff1a3"
						: depth < 16
							? "#ffbd5f"
							: depth < 25
								? "#ad4a58"
								: "#865066";
			c.fillRect(x, y, CELL, CELL);
			depth += CELL;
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
		if (y < HEIGHT && solid(ground, x + 6, y + 6)) {
			path(
				c,
				`M${x} ${y} l-4 -7 l6 4 l2 -8 l3 11Z`,
				night ? "#a2fcff" : sunset ? "#f69645" : "#68aa48",
			);
			if (x % 3 === 0) dot(c, x, y - 9, 3, "#ffed95");
		}
	}
}

function tank(c: Ctx, t: Tank, id: number, active: boolean, aim?: Aim) {
	c.save();
	c.translate(t.x, t.y);
	c.scale(TANK / 46, TANK / 46);
	const color =
		t.team === "red"
			? "#d84d41"
			: t.team === "blue"
				? "#087bb6"
				: (colors[id % colors.length] ?? ink);
	const light = color === "#d84d41" ? "#ff8671" : "#5dd5fa";
	if (active) {
		path(c, "M-10 -85 H10 L0 -74Z", "#ffce43", 2.5);
	}
	box(c, -23, -15, 46, 15, 8, ink);
	for (const x of [-15, -5, 5, 15]) dot(c, x, -7, 4, "#adbfca");
	box(c, -23, -24, 46, 12, 6, color, 3);
	box(c, -17, -35, 34, 16, 6, light, 3);
	c.save();
	c.translate(0, -25);
	c.rotate(aim ? Math.atan2(aim.y, aim.x) : id ? Math.PI + 0.44 : -0.44);
	box(c, 8, -5, 33, 10, 3, color, 3);
	box(c, 34, -7, 10, 14, 3, light, 3);
	if (aim) for (let j = 0; j < 5; j++) dot(c, 53 + j * 10, 0, 3, "#fff");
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
	const labels = b.tanks.flatMap((t, id) =>
		!isAlive(t)
			? []
			: [
					{
						id,
						hp: t.hp,
						maxHp: t.maxHp,
						x: Math.max(60, Math.min(WIDTH * scale - 60, t.x * scale)),
						y: Math.min(HEIGHT * scale - 24, t.y * scale + 5),
					},
				],
	);
	const [first, second] = labels;
	if (
		first &&
		second &&
		Math.abs(first.x - second.x) < 120 &&
		Math.abs(first.y - second.y) < 30
	) {
		const left = Math.min(Math.max(first.x - 60, 60), WIDTH * scale - 180);
		first.x = left;
		second.x = left + 120;
	}
	c.save();
	c.scale(1 / scale, 1 / scale);
	c.font = '700 12px "Noto Sans JP", system-ui, sans-serif';
	c.textAlign = "center";
	c.textBaseline = "top";
	for (const { id, x, y, hp, maxHp } of labels) {
		c.lineWidth = 3;
		c.strokeStyle = ink;
		const team = b.tanks[id]?.team;
		const name = `${team === "red" ? "赤 " : team === "blue" ? "青 " : ""}${names[id] ?? ""}`;
		c.strokeText(name, x, y, 116);
		c.fillStyle = "white";
		c.fillText(name, x, y, 116);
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

export function renderer(canvas: HTMLCanvasElement, names: readonly string[]) {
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
	return (b: Battle, aim?: Aim, trail: Point[] = []) => {
		if (last !== b.ground) {
			landscape(g, b);
			last = b.ground;
		}
		c.drawImage(bg, 0, 0, WIDTH, HEIGHT);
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
					c.strokeStyle = "#fff4d9";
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
						? "#e85453"
						: item.kind === "燃料"
							? "#209675"
							: "#db8725",
					3,
				);
				c.fillStyle = "white";
				c.textAlign = "center";
				c.font = '700 20px "Noto Sans JP", system-ui, sans-serif';
				c.fillText({ 回復: "+", 燃料: "油", 特殊弾: "弾" }[item.kind], 0, 8);
			}
			c.restore();
		}
		b.tanks.forEach((t, id) => {
			if (isAlive(t))
				tank(c, t, id, id === b.active, id === b.active ? aim : undefined);
		});
		trail.forEach((p, i) => {
			dot(c, p.x, p.y, 1 + (3 * i) / trail.length, "#ffffffbb");
		});
		for (const shell of b.shells ?? (b.shell ? [b.shell] : [])) {
			dot(c, shell.x, shell.y, 7, ink);
			dot(c, shell.x - 2, shell.y - 2, 3, "#ffe089");
		}
		if (b.hit && b.weapon === 3 && b.delay > 0.32) {
			c.strokeStyle = "#be78ff";
			c.lineWidth = 7;
			c.beginPath();
			c.arc(b.hit.x, b.hit.y, 75 * (1 - b.delay), 0, 2 * Math.PI);
			c.stroke();
		}
		if (b.hit && b.weapon !== 3 && b.delay > 0.32) {
			c.save();
			c.translate(b.hit.x, b.hit.y);
			c.globalAlpha = (b.delay - 0.32) / 0.53;
			const size = 1.75 - c.globalAlpha;
			c.scale(size, size);
			path(
				c,
				"M-53 0 L-26 -14 L-39 -47 L-8 -27 L8 -64 L17 -29 L52 -44 L36 -10 L63 9 L31 14 L27 42 L6 25 L-19 45 L-20 18Z",
				"#ff932d",
				3,
			);
			dot(c, 0, 0, 26, "#ffe333");
			dot(c, 0, 0, 16, "#fff");
			c.restore();
		}
		playerLabels(c, b, canvas.clientWidth / WIDTH || 1, names);
	};
}
