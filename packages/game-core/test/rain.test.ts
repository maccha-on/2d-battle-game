import { expect, test } from "vitest";
import {
	createBattle, createOnlineBattle, fireVolley, forecastRain, isAlive,
	skip, solid, tick, WIDTH, type Battle,
} from "../src/index.js";

function resolveRound(b: Battle) {
	for (let i = 0; i < 600 && b.phase === "settle"; i++) b = tick(b);
	expect(b.phase).not.toBe("settle");
	return b;
}

test("爆撃は1〜5個。端も同じ位置も抽選対象になる", () => {
	const samples = Array.from({ length: 6000 }, (_, seed) => forecastRain(seed).rain.xs);
	expect(new Set(samples.map((xs) => xs.length))).toEqual(new Set([1, 2, 3, 4, 5]));
	expect(samples.some((xs) => new Set(xs).size < xs.length)).toBe(true);
	expect(samples.flat()).toContain(0);
	expect(samples.flat()).toContain(WIDTH - 1);
});

test("一巡するまで予告を維持し、空中足場は削れても鉄の屋根は残る", () => {
	const start = createBattle("rain");
	const xs = [224, 800];
	const second = skip({ ...start, rain: { xs } });
	expect(second.rain).toEqual({ xs });
	const falling = skip(second);
	expect(falling.rain).toEqual({ xs, y: 0 });
	expect(falling.turn).toBe(2);
	const next = resolveRound(falling);
	expect(next.turn).toBe(3);
	expect(next.rain?.xs.length).toBeGreaterThan(0);
	expect(next.rain?.y).toBeUndefined();
	expect(solid(start.ground, 224, 476)).toBe(true);
	expect(solid(next.ground, 224, 476)).toBe(false);
	expect(solid(next.ground, 800, 684)).toBe(true);
});

test("同じ地点への落下も個別に起爆し、最後の樽まで全滅判定を待つ", () => {
	const b = createBattle("rain");
	const tanks = b.tanks.map((t, i) => ({ ...t, hp: 1, ...(i === 1 ? { x: 1740, y: 940 } : {}) }));
	const next = resolveRound(skip({ ...b, active: 1, tanks, rain: { xs: [396, 396, 1740] } }));
	expect(next.phase).toBe("out");
	expect(next.tanks.some(isAlive)).toBe(false);
	expect(next.events?.filter((e) => e.kind === "impact")).toHaveLength(3);
	expect(next.events?.filter((e) => e.kind === "damage" && e.actor === null)).toHaveLength(2);
});

test("同時操作は一斉行動の後に一度だけ爆撃し、後半も浸水しない", () => {
	const b = createOnlineBattle("rain", 21, [{ character: "cat" }, { character: "dog" }],
		{ mode: "simultaneous", format: "solo", barrelSupplies: true });
	const next = resolveRound(fireVolley({ ...b, round: 12 }, []));
	expect(next.events?.filter((e) => e.kind === "impact")).toHaveLength(b.rain!.xs.length);
	expect(next.round).toBe(13);
	expect(next.water).toBeUndefined();
	expect(next.barrels).toHaveLength(0);
});
