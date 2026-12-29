export const MAX_WIND_LEVEL = 8;
const maxChange = 3;
const accelerationPerLevel = 105 / MAX_WIND_LEVEL;

const levels = Array.from(
	{ length: MAX_WIND_LEVEL * 2 + 1 },
	(_, index) => index - MAX_WIND_LEVEL,
);

export function windAcceleration(level: number): number {
	return level * accelerationPerLevel;
}

// 順番制は手番ごと、同時制は予約開始ごとに使う。反転するときは無風を挟む。
export function nextWind(level: number, sample: number): number {
	const choices = levels.filter((wind) => {
		const change = Math.abs(level - wind);
		return change >= 1 && change <= maxChange && level * wind >= 0;
	});
	return choices[Math.floor(sample * choices.length)] ?? level;
}
