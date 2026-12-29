export const BASE_FUEL = 100;
export const BASE_RANGE = 6;
const characterFuelBonus = {
	cat: 20,
	dog: 0,
	fox: 0,
	strayCat: -40,
};
export type Character = keyof typeof characterFuelBonus;

export function turnFuel(character: Character, hasFuelItem = false): number {
	return BASE_FUEL + characterFuelBonus[character] + (hasFuelItem ? 20 : 0);
}

// 距離の単位は通常戦車の横幅。
export function movementRange(fuel: number): number {
	if (!Number.isFinite(fuel) || fuel < 0) {
		throw new RangeError("燃料は0以上の有限値で指定してください");
	}
	return (fuel * BASE_RANGE) / BASE_FUEL;
}
