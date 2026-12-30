export const WIDTH = 2400,
	HEIGHT = 1000,
	CELL = 2,
	TANK = 44;
export const START_X = [396, 1284] as const;
export const columns = WIDTH / CELL;
export const SOIL = 1,
	ICE = 2,
	STEEL = 3,
	WOOD = 4;
export const canyonBridge = {
	left: 1060,
	right: 1220,
	top: 420,
	bottom: 438,
} as const;
export type Point = { x: number; y: number };
export const maps = {
	meadow: { name: "1. 風車の草原", start: 400 },
	sky: { name: "2. 夕焼け群島", start: 298 },
	warp: { name: "3. 星降る遺跡（ワープ弾∞）", start: 512 },
	canyon: { name: "4. 木橋の渓谷", start: 420 },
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
	const offset = Math.round(92 * Math.sin((step * Math.PI) / 480));
	if (stage === "sky")
		return { x: 1918 + offset, y: 505, width: 124, height: 18 };
	if (stage === "warp")
		return { x: 1850, y: 505 + offset, width: 108, height: 18 };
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
		for (let x = 130; x < 2220; x += CELL) {
			const edge = Math.min(x - 130, 2220 - x);
			const ramp = Math.max(
				0,
				Math.min((x - 560) * 0.18, 38, (1130 - x) * 0.18),
			);
			const hill = Math.max(
				0,
				Math.min(70, (x - 1640) * 0.95, (1810 - x) * 0.95),
			);
			const top = 400 - ramp - hill + Math.max(0, 120 - edge) * 0.22;
			fill(x, top, Math.min(550, top + 32 + edge * 0.42 + ramp + hill));
		}
		for (let x = 54; x < 2346; x += CELL) {
			const edge = Math.min(x - 54, 2346 - x);
			const top = 742 + 20 * Math.cos((x - 460) / 320);
			fill(x, top, Math.min(HEIGHT, top + 48 + edge * 0.55));
		}
		island(540, 190, 248, 52);
		island(1740, 210, 276, 56);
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
	} else if (stage === "warp") {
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
	} else if (stage === "canyon") {
		const { left, right, top, bottom } = canyonBridge;
		for (let x = 170; x < left; x += CELL) {
			const rise = Math.max(0, 54 - Math.abs(x - 755) * 0.26);
			fill(x, top - rise, 550 + 26 * Math.cos(x / 122));
		}
		for (let x = right; x < 2200; x += CELL) {
			const descent = Math.min(86, Math.max(0, x - 1390) * 0.17);
			fill(x, top + descent, 556 + descent + 16 * Math.cos(x / 93));
		}
		block(left, top, right - left, bottom - top, WOOD);
		for (let x = 54; x < 2324; x += CELL)
			fill(x, 765 + 35 * Math.sin(x / 188) + 20 * Math.cos(x / 355), HEIGHT);
		island(640, 232, 210, 48);
		island(916, 142, 154, 42);
		island(1720, 302, 236, 45);
		island(2000, 188, 140, 35);
		island(452, 620, 228, 38);
		island(1488, 622, 164, 34);
	}
	return g;
}

// 初期配置・物資・ワープホールの候補には、戦車が接地できる場所を使う。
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
