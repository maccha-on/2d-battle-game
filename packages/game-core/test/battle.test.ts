import { expect, it } from "vitest";
import {
	airborne,
	aimFromDrag,
	CELL,
	columns,
	createBattle,
	endMove,
	fire,
	fuelLeft,
	HEIGHT,
	meadowPeak,
	meadowStarts,
	movementRange,
	skip,
	solid,
	STEEL,
	TANK,
	tick,
	WIDTH,
} from "../src/index.js";

it("左右の戦車が緩い坂を進み、補給された燃料分で止まる", () => {
	for (const dir of [1, -1] as const) {
		const start = dir === 1 ? createBattle() : skip(createBattle());
		let b = start;
		for (let n = 0; n < 400; n++) b = tick(b, dir);
		expect(b.tanks[b.active]?.x).toBe(
			Number(start.tanks[b.active]?.x) + dir * movementRange(start.fuel) * TANK,
		);
		expect(fuelLeft(b)).toBe(0);
		expect(airborne(b)).toBe(false);
		expect(start.travel).toBe(0);
	}
});

it("草原の足場は最大3段で、橋の下も下段の草原が途切れない", () => {
	const { ground, barrels } = createBattle();
	let maxLayers = 0;
	for (let x = 0; x < WIDTH; x += CELL) {
		let layers = 0;
		for (let y = 0; y < HEIGHT; y += CELL) {
			if (solid(ground, x, y) && !solid(ground, x, y - CELL)) layers++;
		}
		maxLayers = Math.max(layers, maxLayers);
		expect(solid(ground, x, HEIGHT - CELL)).toBe(true);
	}
	expect(maxLayers).toBe(3);
	for (const { x, y } of barrels) {
		expect(solid(ground, x, y)).toBe(true);
		expect(solid(ground, x, y - CELL)).toBe(false);
	}
});

it.each([1, -1] as const)("風車の草原で方向 %i から橋を渡って中央の山頂へ登れる", (dir) => {
	const active = dir === 1 ? 0 : 1;
	let b = { ...createBattle(), active, fuel: 300 };
	const distance = Math.abs(meadowPeak.x - meadowStarts[active]);
	for (let i = 0; i < distance; i++) b = tick(b, dir);
	expect(b.tanks[active]).toMatchObject(meadowPeak);
	expect(airborne(b)).toBe(false);
});

it("草原の初期位置から山越しに相手を狙える", () => {
	const b = { ...createBattle(), wind: 0 };
	let shot = fire(endMove(b), { x: Math.SQRT1_2, y: -Math.SQRT1_2, power: 0.94 });
	for (let i = 0; i < 300 && shot.shell; i++) shot = tick(shot);
	expect(shot.tanks[1]?.hp).toBe(75);
});

it.each([1, -1] as const)("小さな坂を方向 %i から登れて鉄壁で止まる", (dir) => {
	let battle = createBattle();
	const start = meadowStarts[0];
	const ground = battle.ground.slice();
	for (let x = start - 120; x <= start + 120; x += CELL) {
		const distance = (x - start) * dir;
		const rise = Math.min(24, Math.max(0, distance - 20) * 0.6);
		const surface = Math.round((400 - rise) / CELL);
		for (let row = 320 / CELL; row < 460 / CELL; row++)
			ground[row * columns + x / CELL] = row >= surface ? 1 : 0;
		if (distance >= 80 && distance < 100) {
			for (let row = 320 / CELL; row < surface; row++)
				ground[row * columns + x / CELL] = STEEL;
		}
	}
	battle = { ...battle, ground, items: [] };
	for (let i = 0; i < 100; i++) battle = tick(battle, dir);
	const tank = battle.tanks[0];
	expect(tank?.y).toBe(376);
	expect(((tank?.x ?? start) - start) * dir).toBeGreaterThan(60);
	expect(((tank?.x ?? start) - start) * dir).toBeLessThan(80);
});

it("クリックでは撃たず、逆方向への引きで初速を上限まで上げる", () => {
	const start = { x: 100, y: 200 };
	expect(aimFromDrag(start, start)).toBeUndefined();
	expect(aimFromDrag(start, { x: -50, y: 200 })?.power).toBe(0.5);
	expect(aimFromDrag(start, { x: -200, y: 200 })?.power).toBe(1);
	expect(aimFromDrag(start, { x: -200, y: 600 })).toEqual({
		x: 0.6,
		y: -0.8,
		power: 1,
	});
	const b = endMove(createBattle());
	expect(tick(b, 1)).toBe(b);
	expect(fire(b, { x: 0, y: 1, power: 2 })).toBe(b);
});

it("足元を撃つと穴ができ、落下してから次の手番になる", () => {
	const initial = createBattle();
	let b = fire(endMove(initial), { x: 0, y: 1, power: 1 });
	for (let i = 0; i < 20 && b.shell; i++) b = tick(b);
	expect(airborne(b)).toBe(true);
	expect(solid(initial.ground, meadowStarts[0], 400)).toBe(true);
	expect(solid(b.ground, meadowStarts[0], 400)).toBe(false);
	expect(solid(b.ground, meadowStarts[0], 460)).toBe(true);
	expect(skip(b)).toBe(b);
	for (let i = 0; i < 150; i++) b = tick(b);
	expect(b.tanks[0]?.y).toBeGreaterThan(440);
	expect(b.active).toBe(1);
	expect(b.tanks[0]?.turretAngle).toBe(Math.PI / 2);
	expect(b.phase).toBe("move");
});

it("上向きに撃った弾は重力で下降し、場外なら地形は不変", () => {
	const b = endMove(createBattle());
	let shot = fire(b, { x: 0, y: -1, power: 0.4 });
	expect(shot.shell?.vy).toBeLessThan(0);
	for (let i = 0; i < 90; i++) shot = tick(shot);
	expect(shot.shell?.vy).toBeGreaterThan(0);
	let miss = fire(b, { x: -0.4, y: -Math.sqrt(0.84), power: 1 });
	for (let i = 0; i < 260; i++) miss = tick(miss);
	expect(miss.shell).toBeUndefined();
	expect(miss.ground).toBe(b.ground);
});

it("谷に進むと場外に落下する", () => {
	let b = createBattle("warp");
	for (let i = 0; i < 300; i++) b = tick(b, 1);
	expect(b.phase).toBe("out");
});
