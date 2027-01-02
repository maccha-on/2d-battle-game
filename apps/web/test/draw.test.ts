import { expect, it } from "vitest";
import { aimDotCount, windMotion } from "../src/draw.js";

it("風は左右対称に流れ、強さに応じて光の本数と風切り線の速度・頻度が増える", () => {
	expect(windMotion(0)).toMatchObject({ bars: 0, distance: 0 });
	for (let level = 1; level <= 8; level++) {
		const current = windMotion(level);
		const previous = windMotion(level - 1);
		expect(current.bars).toBe(Math.ceil(level / 2));
		expect(windMotion(-level)).toEqual({ ...current, distance: -current.distance });
		expect(current.duration).toBeLessThan(previous.duration);
		expect(current.distance).toBeGreaterThan(previous.distance);
		expect(current.interval).toBeLessThan(previous.interval);
	}
});

it("照準の点数は弾速が25%の境界を越えるたびに増える", () => {
	const speeds = [0, 0.25, 0.2501, 0.5, 0.5001, 0.75, 0.7501, 1];
	expect(speeds.map(aimDotCount)).toEqual([2, 2, 3, 3, 4, 4, 5, 5]);
});
