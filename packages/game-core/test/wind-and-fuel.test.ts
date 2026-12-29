import { expect, it } from "vitest";
import {
	createBattle,
	endMove,
	fire,
	nextWind,
	skip,
	tick,
} from "../src/index.js";

it("風は1〜3段階で変わり、向きが反転するときは無風を挟む", () => {
	for (let level = -8; level <= 8; level++) {
		const changes = new Set<number>();
		for (let i = 0; i < 60; i++) {
			const next = nextWind(level, i / 60);
			expect(Math.abs(next)).toBeLessThanOrEqual(8);
			expect(level * next).toBeGreaterThanOrEqual(0);
			changes.add(Math.abs(next - level));
		}
		expect(Math.min(...changes)).toBe(1);
		expect(Math.max(...changes)).toBe(3);
	}
});

it("ローカル対戦の風は手番で更新され、照準から着弾まで固定される", () => {
	const initial = createBattle();
	const ready = endMove(initial);
	expect(ready.wind).toBe(initial.wind);
	let battle = fire(ready, { x: 0, y: 1, power: 1 });
	for (let i = 0; i < 300 && battle.turn === initial.turn; i++) {
		expect(battle.wind).toBe(initial.wind);
		battle = tick(battle);
	}
	expect(battle.turn).toBe(initial.turn + 1);
	expect(Math.abs(battle.wind - initial.wind)).toBeGreaterThan(0);
	expect(Math.abs(battle.wind - initial.wind)).toBeLessThanOrEqual(3);
});

it("燃料アイテムは取得した手番に反映せず、次の手番から燃料を20増やす", () => {
	const initial = createBattle();
	const cat = initial.tanks[0];
	if (!cat) throw new Error("ネコの初期位置がありません");
	const picked = tick(
		{ ...initial, items: [{ x: cat.x + 1, y: cat.y, kind: "燃料" }] },
		1,
	);
	expect(picked.items).toHaveLength(0);
	expect(picked.fuel).toBe(120);
	const next = skip(skip(picked));
	expect(next.fuel).toBe(140);
	const boosted = tick(
		{ ...next, items: [{ x: cat.x + 1, y: cat.y, kind: "燃料" }] },
		1,
	);
	expect(boosted.items).toHaveLength(1);
	expect(skip(skip(boosted)).fuel).toBe(140);
});
