import {
	CELL,
	CLOUD,
	floodStart,
	meadowPeak,
	woodenBridges,
	shipMasts,
	mineLevels,
	mineShafts,
	barrelPowers,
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
function shipBackdrop(c: Ctx) {
	c.save();
	const sea = c.createLinearGradient(0, 750, 0, HEIGHT);
	sea.addColorStop(0, "#73dfde");
	sea.addColorStop(1, "#10739e");
	c.fillStyle = sea;
	c.fillRect(0, 750, WIDTH, HEIGHT - 750);
	for (let i = 0; i < 94; i++)
		box(c, (i * 197) % WIDTH, 752 + (i * 59) % 440, 34 + i % 5 * 14, 6, 3, "#e7ffff88");
	// 淡い帆と索具は背景。砲弾が当たる帆桁と船板は格子から描く。
	path(c, "M134 640Q195 868 622 1088H1778Q2205 868 2266 640Z", "#b88363");
	for (const y of [760, 960]) {
		for (let x = y === 760 ? 356 : 620; x < WIDTH - 300; x += 256) {
			if (y === 960 && x > 1840) break;
			dot(c, x, y, 36, "#815347");
			dot(c, x, y, 30, "#ffd381");
			dot(c, x, y, 23, "#43738a");
			dot(c, x - 7, y - 8, 7, "#c8f4fe");
		}
	}
	c.strokeStyle = "#97694b";
	c.lineWidth = 5;
	c.stroke(new Path2D("M150 638L680 286Q926 370 1180 160Q1450 426 1720 324L2250 638"));
	for (const { x, top, width } of shipMasts) {
		c.save();
		c.translate(x, top);
		box(c, -13, -78, 26, 718 - top, 6, "#855139");
		const half = width / 2 - 14;
		const bottom = x === 1180 ? 190 : 610 - top;
		path(c, `M${-half} 20H${half}Q${half + 75} 116 ${half} ${bottom}Q0 ${bottom - 48} ${-half} ${bottom}Q${-half + 58} 116 ${-half} 20Z`, "#fff1ce");
		path(c, `M${-half} 20h42Q${-half + 101} 116 ${-half + 42} ${bottom - 10}L${-half} ${bottom}Q${-half + 58} 116 ${-half} 20Z`, "#e77858");
		if (x === 1180) {
			path(c, "M0 -78V-162Q65 -187 166 -146L134 -116L164 -82Q90 -103 0 -78Z", "#222942");
			dot(c, 72, -130, 25, "#fff7dc");
			box(c, 56, -117, 32, 19, 4, "#fff7dc");
			for (const side of [-1, 1]) dot(c, 72 + side * 11, -129, 7, ink);
			c.strokeStyle = "#b75742";
			c.lineWidth = 11;
			c.stroke(new Path2D("M0 77V147M-24 95H24M-48 116Q0 177 48 116"));
			dot(c, 0, 66, 16, "#b75742");
			dot(c, 0, 66, 6, "#fff1ce");
		} else {
			path(c, "M0 -76L104 -52L0 -25Z", "#e34f48");
		}
		c.restore();
	}
	c.restore();
}

function mineBackdrop(c: Ctx) {
	c.save();
	c.fillStyle = "#50506e";
	c.fillRect(0, 0, WIDTH, HEIGHT);
	for (const { floor, ledges } of mineLevels) {
		for (const [left, right] of ledges) {
			const width = right - left;
			const roof = floor - 88;
			box(c, left + 14, roof, width - 28, 198, 52, "#343851");
			for (let x = left + 60; x < right - 30; x += 90)
				box(c, x, roof + 22, 34, 168, 12, "#404261");
			for (const side of [left + 54, right - 54]) {
				const inward = side < left + width / 2 ? 1 : -1;
				box(c, side - 10, roof, 20, 174, 3, "#81615b");
				c.save();
				c.translate(side, roof + 64);
				c.rotate(inward * Math.PI / 4);
				box(c, -7, -84, 14, 90, 2, "#967265");
				c.restore();
			}
			box(c, left + 30, roof, width - 60, 18, 3, "#a07963");
			const lamp = left + width / 2;
			const glow = c.createRadialGradient(lamp, roof + 52, 4, lamp, roof + 52, 100);
			glow.addColorStop(0, "#ffbb51ad");
			glow.addColorStop(1, "#ffc65400");
			c.fillStyle = glow;
			c.fillRect(lamp - 100, roof - 48, 200, 200);
			box(c, lamp - 2, roof + 16, 4, 24, 2, "#282940");
			box(c, lamp - 10, roof + 36, 20, 26, 5, "#ffe895", 3);
			box(c, lamp - 16, roof + 33, 32, 7, 3, "#433749");
		}
	}
	for (const [x, top, bottom] of mineShafts) {
		if (bottom === HEIGHT) continue;
		for (const dx of [-32, 26]) box(c, x + dx, top, 6, bottom - top, 2, "#977662");
		for (let y = top + 10; y < bottom; y += 30)
			box(c, x - 30, y, 60, 6, 2, "#977662");
	}
	c.restore();
}

function meadowBackdrop(c: Ctx) {
	const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(0, "#65c6f5");
	sky.addColorStop(0.55, "#fff7cb");
	sky.addColorStop(1, "#a5ddcf");
	c.fillStyle = sky;
	c.fillRect(0, 0, WIDTH, HEIGHT);
	for (const radius of [158, 114, 80])
		dot(c, 1660, 146, radius, radius === 80 ? "#fff7b1" : "#fffbd038");
	for (const [x, y, k] of [[-60, 90, 0.9], [578, 170, 1.2], [886, 72, 0.56],
		[1370, 258, 0.86], [1770, 98, 0.57], [2160, 316, 1.3]] as const) {
		c.save();
		c.translate(x, y);
		c.scale(k, k);
		path(c, "M0 0Q0 -32 55 -32C61 -97 158 -109 181 -47Q229 -68 242 -20Q298 -20 296 0Z", "#fffdf1");
		box(c, 64, 10, 162, 6, 3, "#fffdf199");
		c.restore();
	}
	// 遠景の稜線から湖岸まで、明るい色を重ねて足場と区別する。
	path(c, "M0 456L244 278L387 374L674 230L1030 502L1480 480L1910 216L2220 428L2400 318V900H0Z", "#95d3df");
	path(c, "M535 300L674 230L810 334L704 290L669 309L622 279Z M1782 295L1910 216L2028 297L1945 266L1910 290L1875 268Z", "#eefaf0");
	path(c, "M0 464Q222 370 410 525Q668 310 930 514Q1220 362 1516 460Q1940 280 2174 484L2400 400V900H0Z", "#72b9c5");
	path(c, "M0 450Q342 685 704 502Q928 416 1210 570Q1490 396 1790 552Q2170 416 2400 564V900H0Z", "#62b8a8");
	path(c, "M0 534Q375 750 928 588T1800 602Q2128 698 2400 512V870H0Z", "#8bc787");
	for (let i = 0; i < 110; i++) {
		const x = i * 23;
		const y = 694 + 28 * Math.sin(x / 170) - 76 * Math.cos(x / 380);
		dot(c, x, y, 36 + 12 * Math.sin(i * 13), "#479987");
		box(c, x - 14, y, 34, 810 - y, 0, "#479987");
	}
	const lake = c.createLinearGradient(0, 764, 0, HEIGHT);
	lake.addColorStop(0, "#b6eff0");
	lake.addColorStop(0.2, "#65c4d8");
	lake.addColorStop(1, "#388db8");
	c.fillStyle = lake;
	c.fillRect(0, 764, WIDTH, HEIGHT - 764);
	for (let i = 0; i < 100; i++)
		box(c, (i * 571) % WIDTH, 768 + (i * 79) % 252, 26 + (i % 8) * 10, 4, 2, "#e3fff6a6");
	for (let i = 0; i < 28; i++)
		box(c, 1640 + Math.sin(i * 7) * i * 4, 770 + i * 8, 28 + (i % 4) * 18, 5, 3, "#fffbc984");

	// 山頂の風車は背景。砲撃で削れたときも背後の丘につながる。
	c.save();
	c.translate(meadowPeak.x, meadowPeak.y);
	path(c, "M-370 204Q-104 -40 56 1Q190 28 370 208Q0 381 -370 204Z", "#98ca81");
	c.scale(0.94, 0.94);
	path(c, "M-58 5L-39 -121H39L58 5Z", "#fff2cd", 3);
	path(c, "M15 -121H39L58 5H24Z", "#e6bb88");
	path(c, "M-51 -117Q-35 -160 0 -164Q35 -160 51 -117Z", "#cc5946", 3);
	box(c, -52, -121, 104, 10, 3, "#944d3b");
	box(c, -13, -31, 26, 36, 12, "#955844");
	for (const x of [-21, 21]) {
		box(c, x - 7, -78, 14, 22, 6, "#47738c");
		box(c, x - 11, -58, 22, 5, 2, "#bb7650");
	}
	c.translate(0, -119);
	c.rotate(0.56);
	for (let i = 0; i < 4; i++) {
		path(c, "M0 -24L-23 -40L-26 -101H0Z", "#fffce4", 3);
		box(c, -26, -95, 26, 9, 0, "#e47753");
		box(c, -3, -106, 7, 106, 2, "#804332");
		c.rotate(Math.PI / 2);
	}
	dot(c, 0, 0, 15, "#744736");
	dot(c, 0, 0, 9, "#ffc867");
	c.restore();
}

function landscape(c: Ctx, b: Battle, original: Uint8Array) {
	const { ground, stage } = b;
	const night = stage === "warp",
		sunset = stage === "sky",
		canyon = stage === "canyon";
	const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(
		0,
		stage === "rain" ? "#47517e" : night ? "#1c2354" : sunset ? "#f18185" : canyon ? "#9ed8ee" : "#6bd2fa",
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
	if (stage !== "rain") {
		dot(c, 908, 92, 67, "#ffffff44");
		dot(c, 908, 92, 49, "#fff5ae");
	}
	if (night) dot(c, 925, 80, 45, "#302d62");
	if (!night && stage !== "ship" && stage !== "rain")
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
		c.scale(1200 / WIDTH, 740 / HEIGHT);
		meadowBackdrop(c);
	} else if (stage === "rain") {
		for (let i = 0; i < 18; i++) {
			const x = i * 76;
			dot(c, x, 10 + Math.sin(i * 1.7) * 22, 78, "#999fbe");
			dot(c, x, -18 + Math.cos(i * 1.7) * 24, 74, "#565e85");
		}
		for (const x of [290, 824]) {
			c.save();
			c.translate(x, 72);
			path(c, "M0 0L-42 86L-8 77L-36 158L30 54L-4 62L26 0Z", "#fff5bd");
			c.restore();
		}
		path(c, "M0 406L134 294L245 359L365 260L592 445L690 315L810 397L1040 230L1200 344V740H0Z", "#888fb0");
		path(c, "M0 464L230 364L426 472L600 334L780 458L994 356L1200 464V740H0Z", "#687891");
	} else if (stage === "ship") {
		c.scale(1200 / WIDTH, 740 / HEIGHT);
		shipBackdrop(c);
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
	if (stage === "mine") mineBackdrop(c);
	c.fillStyle = stage === "meadow" ? "#fff8de47" : stage === "mine" ? "#d5ceee33" : night ? "#dcd7fb66" : "#fff7e873";
	c.fillRect(0, 0, WIDTH, HEIGHT);
	if (stage === "rain") {
		// 坑道の奥に薄い支柱を描き、頭上の土がなくなった場所では消す。
		for (const [center, roof, floor] of [[396, 842, 916], [1996, 860, 940]] as const) {
			for (const x of [center - 66, center + 66]) {
				if (!solid(ground, x, roof - CELL) || !solid(ground, x, floor)) continue;
				c.save();
				c.translate(x, roof);
				box(c, -9, 0, 18, floor - roof, 1, "#93848b");
				path(c, "M-38 0H38L0 38Z", "#93848b");
				box(c, -44, 0, 88, 9, 2, "#766e80");
				dot(c, 0, 14, 4, "#ffe6a0");
				c.restore();
			}
		}
	}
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
			if (stage === "mine") {
				const band = Math.floor((y + 9 * Math.sin(x / 42) + 5 * Math.cos(x / 21)) / 20);
				c.fillStyle = layer < 4 ? "#261e38" : layer < 10 ? "#ffcb75"
					: layer < 18 ? "#b56c44" : ["#34283c", "#493448", "#624254"][band % 3] ?? ink;
				c.fillRect(x, y, CELL, CELL);
				continue;
			}
			if (stage === "ship") {
				if (material === CLOUD) {
					const edge = layer < 4 || !solid(original, x, y + 4);
					c.fillStyle = edge ? "#357ba3" : layer < 24 ? "#ffffff" : "#afdef7";
				} else {
					const seam = y % 20 < 2 || (x + Math.floor(y / 20) * 62) % 156 < 4;
					c.fillStyle = layer < 4 ? "#472737" : layer < 10 ? "#ffc25e"
						: seam ? "#623535" : y % 40 < 20 ? "#9f4e32" : "#bd6836";
				}
				c.fillRect(x, y, CELL, CELL);
				continue;
			}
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
			if (stage === "meadow") {
				const rim = !solid(original, x, y + 5) && y < HEIGHT - 6;
				c.fillStyle = layer < 3 ? "#235941" : layer < 8 ? "#e2ff8d"
					: layer < 18 ? "#96d748" : layer < 25 ? "#53a641"
					: rim ? "#774430" : layer < 38 ? "#d9975e" : "#af6946";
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
	if (stage === "mine") {
		for (let i = 0; i < 136; i++) {
			const x = (i * 353) % WIDTH;
			const y = (i * 151) % HEIGHT;
			if (!solid(ground, x, y) || !solid(ground, x, y - 32) || !solid(ground, x + 16, y + 12)) continue;
			c.save();
			c.translate(x, y);
			path(c, "M-6 2L1 -10L8 -4L6 6L-2 9Z", i % 2 ? "#eeb04c" : "#54c9c4", 2);
			dot(c, 13, 6, 4, i % 2 ? "#ffda77" : "#99efea");
			c.restore();
		}
		return;
	}
	if (stage === "ship") return;
	if (stage === "meadow") {
		for (const { left, right, top } of woodenBridges.meadow) {
			if (materialAt(ground, left, top) !== WOOD) continue;
			c.save();
			c.strokeStyle = "#865033";
			c.lineWidth = 4;
			c.beginPath();
			c.moveTo(left, top - 23);
			c.quadraticCurveTo((left + right) / 2, top + 6, right, top - 23);
			c.stroke();
			for (const x of [left, right]) {
				box(c, x - 5, top - 32, 10, 48, 3, "#9c542c", 2);
				box(c, x - 6, top - 28, 12, 6, 2, "#ffdb80");
			}
			c.restore();
		}
		for (let x = 12; x < WIDTH; x += 22) {
			for (let y = 2; y < HEIGHT; y += CELL) {
				if (solid(original, x, y - CELL) || materialAt(ground, x, y) !== SOIL ||
					!solid(ground, x + 6, y + 8)) continue;
				path(c, `M${x} ${y + 1}l-5 -8 6 4 3 -10 2 10 6 -3 -4 8Z`, "#519c3e");
				if ((x / 2 + y) % 5 === 0) {
					dot(c, x + 3, y - 12, 6, x % 4 ? "#fff7cf" : "#ff9686");
					dot(c, x + 3, y - 12, 3, "#ffbf36");
				}
			}
		}
	}
	for (let i = 0; i < 300; i++) {
		const x = (i * 317) % WIDTH,
			y = 150 + ((i * 61) % (stage === "meadow" ? 1040 : 580));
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
	if (stage === "meadow") return;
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

const supplyColumns = { 回復: 0, 燃料: 1, 特殊弾: 2, ワープホール: 3 };

export function windMotion(level: number) {
	const strength = Math.abs(level);
	return {
		bars: Math.ceil(strength / 2),
		duration: 1400 - 100 * strength,
		interval: 5400 - 425 * strength,
		distance: Math.sign(level) * (140 + 35 * strength),
	};
}

// 風の演出はブラウザだけで抽選し、対戦の乱数と切り離す。
function gustOrigin(b: Battle, distance: number) {
	for (let attempt = 0; attempt < 12; attempt++) {
		const left = 80 + Math.random() * (WIDTH - Math.abs(distance) - 160);
		const y = 90 + Math.random() * (HEIGHT - 200);
		let clear = true;
		for (let x = left - 70; clear && x <= left + Math.abs(distance) + 70; x += CELL) {
			for (let row = y - 16; row <= y + 16; row += CELL) {
				if (solid(b.ground, x, row)) {
					clear = false;
					break;
				}
			}
		}
		if (clear) return { x: distance < 0 ? left - distance : left, y };
	}
}

function drawGust(c: Ctx, origin: Point, level: number, progress: number) {
	const { distance } = windMotion(level);
	c.save();
	c.translate(origin.x + distance * progress, origin.y);
	c.globalAlpha = 0.55 * Math.sin(Math.PI * progress);
	const fade = c.createLinearGradient(-55, 0, 55, 0);
	fade.addColorStop(0, "#ffffff00");
	fade.addColorStop(0.5, "#ffffff");
	fade.addColorStop(1, "#ffffff00");
	c.fillStyle = fade;
	c.fillRect(-55, -2, 110, 4);
	if (Math.abs(level) >= 4) c.fillRect(-36, -14, 50, 3);
	if (Math.abs(level) >= 7) c.fillRect(-14, 11, 58, 3);
	c.restore();
}

export function renderer(
	canvas: HTMLCanvasElement,
	names: readonly string[],
	sheet: HTMLImageElement,
	seat?: number,
) {
	const c = canvas.getContext("2d");
	if (!c) throw new Error("Canvasを初期化できません");
	// 上段は弾種順、中段は物資と地雷、下段中央は全威力共通の木樽。
	const sprite = (row: number, column: number, x: number, y: number, size: number) => {
		if (!sheet.complete || !sheet.naturalWidth) return false;
		const w = sheet.naturalWidth / 5;
		const h = sheet.naturalHeight / 3;
		c.drawImage(sheet, column * w, row * h, w, h, x - size / 2, y - size / 2, size, size);
		return true;
	};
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
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	let gust: Point | undefined;
	let wind = 0, nextGust = 0, started = 0, lastFrame = 0, progress = 0;
	// 静止中は風が見えている間だけ、最大30fpsで再描画する。
	function stepWind(b: Battle, now: number, finished: boolean) {
		const level = reduced.matches || finished || b.phase === "out" ? 0 : b.wind;
		if (level !== wind || b.stage !== originalStage) {
			wind = level;
			nextGust = now + 700;
			const clear = !!gust;
			gust = undefined;
			return clear;
		}
		if (!wind || now - lastFrame < 1000 / 30) return false;
		if (!gust) {
			if (now < nextGust) return false;
			const motion = windMotion(wind);
			nextGust = now + motion.interval;
			gust = gustOrigin(b, motion.distance);
			if (!gust) return false;
			started = now;
		}
		lastFrame = now;
		progress = (now - started) / 1000;
		if (progress >= 1) gust = undefined;
		return true;
	}
	const draw = (b: Battle, aim?: Aim, trail: Point[] = []) => {
		if (originalStage !== b.stage) {
			gust = undefined;
			original = terrain(b.stage);
			originalStage = b.stage;
			last = undefined;
		}
		if (last !== b.ground) {
			landscape(g, b, original);
			last = b.ground;
		}
		c.drawImage(bg, 0, 0, WIDTH, HEIGHT);
		if (gust && wind === b.wind && b.phase !== "out") drawGust(c, gust, wind, progress);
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
		if (b.rain && b.phase !== "out") {
			const markers: number[] = [];
			for (const x of [...b.rain.xs].sort((a, b) => a - b)) {
				c.save();
				c.translate(x, 0);
				if (b.rain.y === undefined) {
					const markerX = Math.min(WIDTH - 36, Math.max(36, x));
					let level = 0;
					while (markerX - (markers[level] ?? -Infinity) < 70) level++;
					markers[level] = markerX;
					c.translate(markerX - x, level * 68);
					path(c, "M-32 16H32L32 50L0 82L-32 50Z", "#fff6d5", 3);
					path(c, "M-27 21H27V48L0 75L-27 48Z", "#d32837");
					box(c, -4, 28, 8, 21, 3, "#fff");
					dot(c, 0, 57, 4, "#fff");
				} else {
					c.translate(0, b.rain.y - 20);
					c.rotate(b.rain.y / 95);
					if (!sprite(2, 2, 0, 0, 44)) box(c, -16, -20, 32, 40, 7, "#ad672b", 3);
				}
				c.restore();
			}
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
		if ((b.rules || b.stage === "ship") && (b.round ?? 0) >= floodStart(b.stage) - 1) {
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
		for (const { x, y } of b.barrels) {
			if (!sprite(2, 2, x, y - 20, 44))
				box(c, x - 16, y - 40, 32, 40, 7, "#ad672b", 3);
		}
		for (const item of b.items) {
			const size = item.kind === "ワープホール" ? 54 : 44;
			if (!sprite(1, supplyColumns[item.kind], item.x, item.y - 20, size))
				dot(c, item.x, item.y - 20, 16, "#ffbf47");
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
			const weapon = "weapon" in shell ? Number(shell.weapon) : b.weapon;
			c.save();
			c.translate(shell.x, shell.y);
			c.rotate(Math.atan2(shell.vy, shell.vx) + Math.PI / 4);
			if (!sprite(0, weapon, 0, 0, 24)) dot(c, 0, 0, 7, ink);
			c.restore();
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
				const size = (0.75 + progress) * (event.barrel ? barrelPowers[event.barrel].radius : 1);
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
	return { draw, stepWind };
}
