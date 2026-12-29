import { expect, it } from "vitest";
import {
	chooseWeapon,
	createBattle,
	createPractice,
	CELL,
	endMove,
	fire,
	tick,
	WIDTH,
	type Battle,
} from "../src/index.js";

function finishShot(initial: Battle) {
	let battle = initial;
	for (
		let i = 0;
		i < 1000 && ["flight", "settle"].includes(battle.phase);
		i++
	) {
		battle = tick(battle);
	}
	return battle;
}

it("練習では全弾種が無制限で、発射後も同じ戦車を操作する", () => {
	const initial = createPractice();
	expect(initial.tanks).toHaveLength(1);
	expect(initial.tanks[0]?.ammo).toEqual(Array(5).fill(Infinity));
	const aim = { x: 0, y: 1, power: 0.6 };
	const shot = finishShot(fire(endMove(chooseWeapon(initial, 4)), aim));
	expect(shot.phase).toBe("move");
	expect(shot.active).toBe(initial.active);
	expect(shot.weapon).toBe(4);
	expect(shot.tanks[0]?.ammo[4]).toBe(Infinity);
	expect(shot.practice?.last).toMatchObject({
		aim,
		impact: expect.any(Object),
	});
	expect(shot.ground).not.toBe(initial.ground);
	expect(shot.tanks[0]?.hp).toBe(100);
});

it("弱い逆風でも半マップ先の固定標的に届く", () => {
	const initial = createPractice("meadow", -2);
	const player = initial.tanks[0];
	if (!initial.practice || !player) throw new Error("練習状態を作れません");
	// 地形による遮蔽を除き、マップの半分にあたる距離で射程を確認する。
	const target = { x: player.x + 840, y: player.y - 25 };
	const ground = new Uint8Array(initial.ground.length);
	ground.fill(1, (player.y / CELL) * (WIDTH / CELL));
	const ready = endMove({
		...initial,
		ground,
		practice: { ...initial.practice, target },
	});
	const angle = Math.SQRT1_2;
	const launched = fire(ready, { x: angle, y: -angle, power: 0.82 });
	expect(launched.shell?.vx).toBeCloseTo(910 * angle * 0.82);
	expect(tick(launched).shell?.vx).toBeLessThan(launched.shell?.vx ?? 0);
	const shot = finishShot(launched);
	expect(shot.practice).toMatchObject({ target, hits: 1, shots: 1 });
});

it("練習の風は発射から着弾処理まで固定され、次の射撃に向けて変わる", () => {
	const initial = createPractice("meadow", -2);
	let battle = fire(endMove(initial), { x: 0, y: 1, power: 0.6 });
	for (let i = 0; i < 300 && battle.phase !== "move"; i++) {
		expect(battle.wind).toBe(initial.wind);
		battle = tick(battle);
	}
	expect(battle.phase).toBe("move");
	expect(Math.abs(battle.wind - initial.wind)).toBeGreaterThan(0);
	expect(Math.abs(battle.wind - initial.wind)).toBeLessThanOrEqual(3);
});

it("基本HP100の戦車は通常弾の直撃4発で脱落する", () => {
	let battle = createBattle();
	for (let shot = 1; shot <= 4; shot++) {
		const target = battle.tanks[1];
		if (!target) throw new Error("対戦相手がいません");
		battle = finishShot({
			...battle,
			active: 0,
			phase: "flight",
			shell: { x: target.x, y: target.y - 39, vx: 0, vy: 180 },
		});
		expect(battle.tanks[1]?.hp).toBe(100 - 25 * shot);
		expect(battle.phase).toBe(shot === 4 ? "out" : "move");
	}
});
