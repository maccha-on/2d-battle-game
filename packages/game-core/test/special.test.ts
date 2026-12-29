import { expect, it } from "vitest";
import {
	airborne,
	createBattle,
	cancelAim,
	chooseWeapon,
	endMove,
	fire,
	solid,
	skip,
	tick,
	type Battle,
} from "../src/index.js";

function land(b: Battle, x: number, y: number) {
	return tick({
		...b,
		phase: "flight",
		shell: { x, y: y - 1, vx: 0, vy: 180 },
	});
}
it("照準の取消後は残り燃料で移動を続ける", () => {
	const b = tick(createBattle(), 1);
	expect(tick(cancelAim(endMove(b)), 1).travel).toBe(2);
});
it("弾は発射時だけ消費し、手番が変わると通常弾に戻す", () => {
	const initial = createBattle();
	expect(chooseWeapon(initial, 4)).toBe(initial);
	let b = fire(endMove(chooseWeapon(initial, 1)), { x: 0, y: 1, power: 0.5 });
	expect(b.tanks[0]?.ammo[1]).toBe(0);
	expect(initial.tanks[0]?.ammo[1]).toBe(1);
	for (let i = 0; i < 200; i++) b = tick(b);
	expect(b.weapon).toBe(0);
	expect(b.active).toBe(1);
	const next = skip(b);
	expect(chooseWeapon(next, 1)).toBe(next);
});
it("徹甲弾は直撃40、爆風弾は周囲を吹き飛ばす", () => {
	const b = createBattle();
	expect(land(chooseWeapon(b, 1), 1284, 362).tanks[1]?.hp).toBe(60);
	const blast = land(chooseWeapon(b, 2), 1240, 412);
	expect(blast.tanks[1]?.vx).toBeGreaterThan(0);
	expect(blast.tanks[1]?.vy).toBeLessThan(0);
});
it("イヌの掘削弾は通常弾より広く削る", () => {
	const b = skip(createBattle());
	expect(solid(land(b, 396, 400).ground, 396, 470)).toBe(true);
	expect(solid(land(chooseWeapon(b, 4), 396, 400).ground, 396, 470)).toBe(
		false,
	);
});
it("ワープ弾は足場に移動し、地形を変えない", () => {
	const b = chooseWeapon(createBattle(), 3);
	const result = land(b, 852, 128);
	expect(result.tanks[0]).toMatchObject({ x: 852, y: 128, hp: 100 });
	expect(result.ground).toBe(b.ground);
});
it("遺跡のワープ弾を使っても減らない", () => {
	const b = fire(endMove(chooseWeapon(createBattle("warp"), 3)), {
		x: 1,
		y: 0,
		power: 1,
	});
	expect(b.tanks[0]?.ammo[3]).toBe(Infinity);
});
it.each(["meadow", "sky", "warp"] as const)(
	"%s のワープホールに触れると別の足場に移動する",
	(stage) => {
		let b = createBattle(stage, 42);
		expect(airborne(b)).toBe(false);
		expect(b.items[0]?.kind).toBe("ワープホール");
		for (let i = 0; i < 90 && b.items.length; i++) b = tick(b, -1);
		expect(b.items).toHaveLength(0);
		expect(b.notice).toBe("ワープホールで移動しました");
		expect(airborne(b)).toBe(false);
		expect(b.tanks[0]?.x).not.toBe(356);
	},
);
