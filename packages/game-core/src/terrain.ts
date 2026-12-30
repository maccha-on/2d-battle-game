export const WIDTH = 2400,
	HEIGHT = 1000,
	CELL = 2,
	TANK = 44;
export const START_X = [396, 1284] as const;
export const columns = WIDTH / CELL;
export const SOIL = 1,
	ICE = 2,
	STEEL = 3;
export type Point = { x: number; y: number };
export const maps = {
	meadow: { name: "風車の草原", hint: "空中・地上・地下", start: 400 },
	sky: { name: "夕焼け群島", hint: "浮島と動く足場", start: 298 },
	warp: { name: "星降る遺跡", hint: "ワープ弾 ∞・氷の床", start: 512 },
};
export type Stage = keyof typeof maps;

export function materialAt(g: Uint8Array, x: number, y: number) {
	if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return 0;
	return g[Math.floor(y / CELL) * columns + Math.floor(x / CELL)] ?? 0;
}

export function solid(g: Uint8Array, x: number, y: number) {
	return materialAt(g, x, y) !== 0;
}

export function movingPlatform(stage: Stage, step = 0) {
	if (stage === "meadow") return;
	const offset = Math.round(92 * Math.sin((step * Math.PI) / 480));
	return stage === "sky"
		? { x: 1918 + offset, y: 505, width: 124, height: 18 }
		: { x: 1850, y: 505 + offset, width: 108, height: 18 };
}

export function terrain(stage: Stage) {
	const g = new Uint8Array((columns * HEIGHT) / CELL);
	function fill(x: number, top: number, bottom: number, material = SOIL) {
		for (
			let row = Math.round(top / CELL);
			row < Math.min(bottom, HEIGHT) / CELL;
			row++
		)
			g[row * columns + x / CELL] = material;
	}
	function block(
		left: number,
		top: number,
		width: number,
		height: number,
		material: number,
	) {
		for (let x = left; x < left + width; x += CELL)
			fill(x, top, top + height, material);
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
			const d = x < 840 ? x : Math.abs(1680 - x);
			if (d < 730)
				fill(
					x,
					400 - 23 * Math.sin((d - 396) / 86),
					530 + 27 * Math.sin(d / 47),
				);
			if (x < 1680 && d > 758) fill(x, 426 + (840 - d) * 0.35, 504);
			if (x < 940 || (x > 1060 && x < 2230))
				fill(x, 811 + 36 * Math.cos(d / 94), HEIGHT);
			if (x < 48) fill(x, 420, HEIGHT);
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
		island(1850, 204, 226, 44);
		island(2140, 322, 282, 64);
		island(1980, 578, 292, 56);
		island(2280, 680, 186, 44);
		block(1550, 344, 20, 72, STEEL);
		block(2088, 540, 18, 54, STEEL);
	} else if (stage === "sky") {
		for (const x of START_X) island(x, 298, 264, 56);
		for (const x of [148, 710, 1010, 1516]) island(x, 138, 152, 39);
		island(850, 365, 285, 53);
		for (const x of [188, 550, 1120, 1488]) island(x, 533, 194, 57);
		for (const x of [148, 428, 887, 1280, 1550]) island(x, 748, 168, 44);
		island(1780, 180, 202, 46);
		island(2190, 282, 278, 56);
		island(1710, 508, 148, 38);
		island(2240, 510, 202, 54);
		island(1935, 722, 224, 52);
		island(2250, 797, 180, 35);
	} else {
		for (const x of START_X) island(x, 512, 196, 120);
		for (const x of [220, 670, 1010, 1460]) island(x, 334, 140, 90);
		for (const x of [118, 490, 1188, 1562]) island(x, 152, 132, 74);
		island(840, 170, 248, 65);
		island(840, 618, 188, 75);
		island(205, 795, 232, 62);
		island(1450, 795, 212, 62);
		island(1768, 190, 160, 54);
		island(2140, 300, 192, 66);
		island(1640, 510, 212, 55);
		island(2160, 520, 244, 60);
		island(1750, 752, 180, 62);
		island(2204, 795, 244, 48);
		block(2070, 516, 170, 18, ICE);
		block(1120, 680, 20, 128, STEEL);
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
