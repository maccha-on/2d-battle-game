import { describe, expect, it } from "vitest";
import { movementRange, turnFuel } from "../src/index.js";

describe("燃料に応じた移動距離", () => {
	it.each([
		[0, 0],
		[100, 6],
		[120, 7.2],
		[60, 3.6],
		[140, 8.4],
		[80, 4.8],
	])("燃料%iで戦車%s台分", (fuel, range) => {
		expect(movementRange(fuel)).toBeCloseTo(range);
	});

	it.each([-1, Number.NaN, Infinity])("不正な燃料 %s を拒否する", (fuel) => {
		expect(() => movementRange(fuel)).toThrow(RangeError);
	});
});

it.each([
	["cat", 120, 140],
	["dog", 100, 120],
	["fox", 100, 120],
	["strayCat", 60, 80],
] as const)("%s の燃料補正は固定値で加算する", (character, base, boosted) => {
	expect(turnFuel(character)).toBe(base);
	expect(turnFuel(character, true)).toBe(boosted);
});
