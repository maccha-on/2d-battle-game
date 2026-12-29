export const WIDTH = 1680,
	HEIGHT = 980,
	CELL = 2,
	TANK = 44;
export const START_X = [396, 1284] as const;
export const columns = WIDTH / CELL;
export type Point = { x: number; y: number };
export const maps = {
	meadow: { name: "風車の草原", hint: "空中・地上・地下", start: 400 },
	sky: { name: "夕焼け群島", hint: "浮島のみ", start: 298 },
	warp: { name: "星降る遺跡", hint: "ワープ弾 ∞", start: 512 },
};
export type Stage = keyof typeof maps;

export function solid(g: Uint8Array, x: number, y: number) {
	return (
		x >= 0 &&
		x < WIDTH &&
		y >= 0 &&
		y < HEIGHT &&
		g[Math.floor(y / CELL) * columns + Math.floor(x / CELL)] === 1
	);
}

export function terrain(stage: Stage) {
	const g = new Uint8Array((columns * HEIGHT) / CELL);
	function fill(x: number, top: number, bottom: number) {
		for (
			let row = Math.round(top / CELL);
			row < Math.min(bottom, HEIGHT) / CELL;
			row++
		)
			g[row * columns + x / CELL] = 1;
	}
	// 中心、足場の高さ、幅、厚み。底面は中央ほど厚くする。
	function island(center: number, y: number, width: number, depth: number) {
		const left = Math.ceil((center - width / 2) / CELL) * CELL;
		for (let x = left; x < center + width / 2; x += CELL) {
			const d = ((x - center) * 2) / width;
			fill(
				x,
				y + 10 * d * d,
				y + 20 + depth * (1 - d * d) + 4 * Math.cos(x / 10),
			);
		}
	}
	if (stage === "meadow") {
		for (let x = 0; x < WIDTH; x += CELL) {
			const d = Math.min(x, WIDTH - x);
			if (d < 730)
				fill(
					x,
					400 - 23 * Math.sin((d - 396) / 86),
					530 + 27 * Math.sin(d / 47),
				);
			if (d > 758) fill(x, 426 + (840 - d) * 0.35, 504);
			if (d < 760) fill(x, 811 + 36 * Math.cos(d / 94), HEIGHT);
			if (d < 48) fill(x, 420, HEIGHT);
		}
		island(170, 232, 214, 60);
		island(282, 104, 160, 37);
		island(625, 234, 232, 51);
		island(852, 128, 188, 40);
		island(1060, 272, 186, 50);
		island(1474, 172, 238, 53);
		island(194, 618, 198, 38);
		island(540, 690, 206, 40);
		island(850, 635, 214, 54);
		island(1220, 672, 228, 54);
		island(1500, 595, 150, 48);
	} else if (stage === "sky") {
		for (const x of START_X) island(x, 298, 264, 56);
		for (const x of [148, 710, 1010, 1516]) island(x, 138, 152, 39);
		island(850, 365, 285, 53);
		for (const x of [188, 550, 1120, 1488]) island(x, 533, 194, 57);
		for (const x of [148, 428, 887, 1280, 1550]) island(x, 748, 168, 44);
	} else {
		for (const x of START_X) island(x, 512, 196, 120);
		for (const x of [220, 670, 1010, 1460]) island(x, 334, 140, 90);
		for (const x of [118, 490, 1188, 1562]) island(x, 152, 132, 74);
		island(840, 170, 248, 65);
		island(840, 618, 188, 75);
		island(205, 795, 232, 62);
		island(1450, 795, 212, 62);
		for (const [left, top] of [
			[62, 660],
			[776, 420],
			[922, 420],
			[1568, 650],
		] as const) {
			for (let x = left; x < left + 24; x += CELL) fill(x, top, top + 200);
		}
	}
	return g;
}

// ワープ先には戦車の高さと接地幅がある場所だけを使う。
export function landable(g: Uint8Array, x: number, y: number) {
	if (x < TANK / 2 || x > WIDTH - TANK / 2 || !solid(g, x, y)) return false;
	for (let dx = -20; dx <= 20; dx += CELL) {
		if (!solid(g, x + dx, y + 12)) return false;
		for (let dy = 12; dy <= 68; dy += CELL)
			if (solid(g, x + dx, y - dy)) return false;
	}
	return true;
}

export function landingSites(g: Uint8Array) {
	const sites: Point[] = [];
	for (let x = 36; x < WIDTH - 32; x += 24) {
		for (let y = 80; y < HEIGHT; y += CELL) {
			if (solid(g, x, y) && !solid(g, x, y - CELL) && landable(g, x, y))
				sites.push({ x, y });
		}
	}
	return sites;
}
