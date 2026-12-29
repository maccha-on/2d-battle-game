import { expect, it } from "vitest";
import {
	airborne,
	aimFromDrag,
	createBattle,
	endMove,
	fire,
	fuelLeft,
	movementRange,
	skip,
	solid,
	TANK,
	tick,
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

it("クリックでは撃たず、逆方向への引きで初速を上限まで上げる", () => {
	const start = { x: 100, y: 200 };
	expect(aimFromDrag(start, start)).toBeUndefined();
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
	expect(solid(initial.ground, 396, 400)).toBe(true);
	expect(solid(b.ground, 396, 400)).toBe(false);
	expect(solid(b.ground, 396, 460)).toBe(true);
	expect(skip(b)).toBe(b);
	for (let i = 0; i < 150; i++) b = tick(b);
	expect(b.tanks[0]?.y).toBeGreaterThan(440);
	expect(b.active).toBe(1);
	expect(b.phase).toBe("move");
});

it("上向きに撃った弾は重力で下降し、場外なら地形は不変", () => {
	const b = endMove(createBattle());
	let shot = fire(b, { x: 0, y: -1, power: 0.4 });
	expect(shot.shell?.vy).toBeLessThan(0);
	for (let i = 0; i < 90; i++) shot = tick(shot);
	expect(shot.shell?.vy).toBeGreaterThan(0);
	let miss = fire(b, { x: -0.6, y: -0.8, power: 1 });
	for (let i = 0; i < 100; i++) miss = tick(miss);
	expect(miss.shell).toBeUndefined();
	expect(miss.ground).toBe(b.ground);
});

it("谷に進むと場外に落下する", () => {
	let b = createBattle("warp");
	for (let i = 0; i < 300; i++) b = tick(b, 1);
	expect(b.phase).toBe("out");
});
