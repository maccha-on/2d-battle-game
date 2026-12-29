import { BASE_FUEL, movementRange, turnFuel, type Character } from "./fuel.ts";
import { MAX_WIND_LEVEL, nextWind, windAcceleration } from "./wind.ts";
import {
	CELL,
	HEIGHT,
	TANK,
	START_X,
	WIDTH,
	columns,
	solid,
	landable,
	landingSites,
	maps,
	terrain,
	type Point,
	type Stage,
} from "./terrain.ts";
export * from "./terrain.ts";
export const STEP = 1 / 120;
const gravity = 620;
export const TARGET_RADIUS = 22;
export const weapons = [
	{ name: "通常弾", damage: 25, radius: 1, tip: "標準の砲撃" },
	{ name: "徹甲弾", damage: 40, radius: 0.3, tip: "高威力・小さな穴" },
	{ name: "爆風弾", damage: 20, radius: 0.5, tip: "周囲の戦車を吹き飛ばす" },
	{ name: "ワープ弾", damage: 0, radius: 0, tip: "着弾した足場へ移動" },
	{ name: "掘削弾", damage: 15, radius: 2, tip: "広い範囲の地面を削る" },
] as const;
type Body = Point & { vx: number; vy: number };
export type Tank = Body & {
	character: Character;
	hp: number;
	maxHp: number;
	ammo: number[];
	boost: boolean;
	team?: Team;
	minesLeft?: number;
};
export type Aim = Point & { power: number };
export type Team = "red" | "blue";
export type Direction = -1 | 0 | 1;
export type Flight = Body & { owner: number; weapon: number };
type Mine = Point & { owner: number; armed: boolean };
type Practice = {
	target: Point;
	shots: number;
	hits: number;
	last?: { origin: Point; aim: Aim; impact?: Point };
};
export type Item = Point & {
	kind: "回復" | "特殊弾" | "燃料" | "ワープホール";
};
export type Battle = {
	stage: Stage;
	rules?: { mode: "sequential" | "simultaneous"; format: "solo" | "team" };
	round?: number;
	water?: number;
	mines?: Mine[];
	shells?: Flight[];
	ground: Uint8Array;
	tanks: Tank[];
	active: number;
	turn: number;
	travel: number;
	fuel: number;
	wind: number;
	phase: "move" | "aim" | "flight" | "settle" | "out";
	shell?: Body;
	hit?: Point;
	delay: number;
	weapon: number;
	seed: number;
	items: Item[];
	notice: string;
	practice?: Practice;
};

export function createBattle(stage: Stage = "meadow", seed = 1): Battle {
	const ground = terrain(stage);
	const tanks = START_X.map<Tank>((x, i) => ({
		x,
		character: i === 0 ? "cat" : "dog",
		y: maps[stage].start,
		vx: 0,
		vy: 0,
		hp: 100,
		maxHp: 100,
		boost: false,
		ammo: [Infinity, 1, 1, stage === "warp" ? Infinity : 1, i],
	}));
	const sites = landingSites(ground);
	const hole = sites.find(
		(p) => p.x === START_X[0] - 72 && Math.abs(p.y - maps[stage].start) < 40,
	);
	const windSeed = random(seed);
	return {
		stage,
		ground,
		tanks,
		phase: "move",
		active: 0,
		turn: 1,
		fuel: turnFuel("cat"),
		wind: Math.floor(toSample(windSeed) * 3) - 1,
		travel: 0,
		delay: 0,
		weapon: 0,
		seed: windSeed,
		items: hole ? [{ ...hole, kind: "ワープホール" }] : [],
		notice: "",
	};
}

export const characters = {
	cat: "ネコ",
	dog: "イヌ",
	fox: "キツネ",
	strayCat: "ドラネコ",
} satisfies Record<Character, string>;

export function shuffled<T>(items: readonly T[], seed: number) {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		seed = random(seed);
		const j = Math.floor(toSample(seed) * (i + 1));
		const value = result[i];
		const other = result[j];
		if (value !== undefined && other !== undefined) {
			result[i] = other;
			result[j] = value;
		}
	}
	return result;
}

export function createOnlineBattle(
	stage: Stage,
	seed: number,
	lineup: { character: Character; team?: Team }[],
	rules: NonNullable<Battle["rules"]>,
): Battle {
	const b = createBattle(stage, seed);
	const positions = shuffled(landingSites(b.ground), seed);
	const tanks = lineup.map(({ character, team }, i): Tank => {
		const p = positions[i];
		if (!p) throw new Error("開始位置が不足しています");
		const hp = character === "strayCat" ? 120 : 100;
		return {
			...p,
			character,
			team,
			hp,
			maxHp: hp,
			vx: 0,
			vy: 0,
			boost: false,
			minesLeft: character === "fox" ? 2 : 0,
			ammo: [
				Infinity,
				1,
				1,
				stage === "warp" ? Infinity : 1,
				character === "dog" ? 1 : 0,
			],
		};
	});
	return {
		...b,
		tanks,
		rules,
		round: 1,
		items: [],
		mines: [],
		fuel: turnFuel(tanks[0]?.character ?? "dog"),
	};
}

export function isAlive(t: Tank) {
	return t.hp > 0 && t.y < HEIGHT;
}

export function battleEnded(b: Battle) {
	const alive = b.tanks.filter(isAlive);
	if (b.rules?.format === "team")
		return new Set(alive.map((t) => t.team)).size <= 1;
	return b.practice ? alive.length === 0 : alive.length <= 1;
}

export function createPractice(
	stage: Stage = "meadow",
	wind = 0,
	seed = 1,
): Battle {
	const {
		tanks: [player, other],
		...battle
	} = createBattle(stage, seed);
	if (!player || !other) throw new Error("練習用の開始位置がありません");
	return {
		...battle,
		wind: Number.isInteger(wind) && Math.abs(wind) <= MAX_WIND_LEVEL ? wind : 0,
		tanks: [{ ...player, ammo: weapons.map(() => Infinity) }],
		items: [],
		practice: {
			target: { x: other.x, y: other.y - 26 },
			shots: 0,
			hits: 0,
		},
	};
}

export function chooseWeapon(b: Battle, id: number) {
	if (
		(b.phase !== "move" && b.phase !== "aim") ||
		!weapons[id] ||
		!(Number(b.tanks[b.active]?.ammo[id]) > 0)
	)
		return b;
	return { ...b, weapon: id };
}

function random(seed: number) {
	return (Math.imul(1664525, seed) + 1013904223) >>> 0;
}
function toSample(seed: number) {
	return seed / 4294967296;
}
function pick<T>(list: readonly T[], seed: number) {
	return list[Math.floor(toSample(seed) * list.length)];
}
function vacant(b: Battle) {
	return landingSites(b.ground).filter((p) =>
		[...b.tanks, ...b.items].every(
			(q) => Math.hypot(q.x - p.x, q.y - p.y) > 76,
		),
	);
}
function spawn(b: Battle): Battle {
	if (b.items.length >= 3) return b;
	const seed = random(b.seed),
		site = pick(vacant(b), seed);
	const kind = pick(
		["回復", "燃料", "特殊弾", "ワープホール"] as const,
		random(seed),
	);
	if (!site || !kind) return b;
	return { ...b, seed: random(seed), items: [...b.items, { ...site, kind }] };
}
function collect(b: Battle): Battle {
	for (const item of b.items) {
		for (const [id, t] of b.tanks.entries()) {
			if (
				t.hp <= 0 ||
				Math.abs(t.x - item.x) > 32 ||
				Math.abs(t.y - item.y) > 28
			)
				continue;
			const tank = { ...t };
			const seed = random(b.seed);
			let notice = "HPが回復しました";
			switch (item.kind) {
				case "ワープホール": {
					const target = pick(vacant(b), seed);
					if (!target) continue;
					Object.assign(tank, target, { vx: 0, vy: 0 });
					notice = "ワープホールで移動しました";
					break;
				}
				case "回復":
					if (t.hp >= t.maxHp) continue;
					tank.hp = Math.min(t.maxHp, t.hp + 20);
					break;
				case "燃料":
					if (t.boost) continue;
					tank.boost = true;
					notice = "次の手番から燃料が20増えます";
					break;
				case "特殊弾": {
					const slot = pick(
						[1, 2, 3, 4].filter((i) => Number(t.ammo[i]) < 3),
						seed,
					);
					if (!slot) continue;
					tank.ammo = t.ammo.map((n, i) => (i === slot ? n + 1 : n));
					notice = `${weapons[slot]?.name}を1発獲得しました`;
					break;
				}
			}
			return {
				...b,
				seed,
				notice,
				tanks: b.tanks.map((v, i) => (i === id ? tank : v)),
				items: b.items.filter((v) => v !== item),
			};
		}
	}
	return b;
}
export function aimFromDrag(start: Point, end: Point): Aim | undefined {
	const dx = start.x - end.x;
	const dy = start.y - end.y;
	const length = Math.hypot(dx, dy);
	if (!Number.isFinite(length) || length < 5) return;
	return { x: dx / length, y: dy / length, power: Math.min(1, length / 150) };
}

export function airborne(b: Battle) {
	return b.tanks.some(
		(t) => isAlive(t) && (t.vy !== 0 || !solid(b.ground, t.x, t.y)),
	);
}

export function endMove(b: Battle): Battle {
	return b.phase === "move" && !airborne(b) ? { ...b, phase: "aim" } : b;
}

export function cancelAim(b: Battle): Battle {
	return b.phase === "aim" ? { ...b, phase: "move" } : b;
}

function nextTurn(b: Battle): Battle {
	const seed = random(b.seed);
	const wind = nextWind(b.wind, toSample(seed));
	if (b.practice)
		return {
			...b,
			phase: "move",
			travel: 0,
			delay: 0,
			hit: undefined,
			seed,
			wind,
		};
	if (battleEnded(b)) return { ...b, phase: "out" };
	const active =
		b.rules?.mode === "simultaneous"
			? b.tanks.findIndex(isAlive)
			: (Array.from(
					{ length: b.tanks.length },
					(_, i) => (b.active + i + 1) % b.tanks.length,
				).find((i) => {
					const t = b.tanks[i];
					return t && isAlive(t);
				}) ?? -1);
	const tank = b.tanks[active];
	if (!tank) return { ...b, phase: "out" };
	const newRound = b.rules?.mode === "simultaneous" || active <= b.active;
	const round = (b.round ?? 1) + (newRound ? 1 : 0);
	const water =
		b.rules && round >= 10 ? Math.max(0, HEIGHT - (round - 9) * 38) : undefined;
	const next = applyHazards({
		...b,
		weapon: 0,
		notice: "",
		fuel: turnFuel(tank.character, tank.boost),
		active,
		wind,
		seed,
		water,
		round,
		turn: b.turn + 1,
		travel: 0,
		phase: "move",
		hit: undefined,
		delay: 0,
	});
	if (battleEnded(next)) return { ...next, phase: "out" };
	const survivor = next.tanks[active];
	if (survivor && !isAlive(survivor)) {
		const candidate = next.tanks.findIndex((t, i) => i > active && isAlive(t));
		const index = candidate >= 0 ? candidate : next.tanks.findIndex(isAlive);
		const current = next.tanks[index];
		if (current) {
			next.active = index;
			next.fuel = turnFuel(current.character, current.boost);
		}
	}
	return newRound ? spawn(next) : next;
}

export function skip(b: Battle): Battle {
	return (b.phase === "aim" || b.phase === "move") && !airborne(b)
		? nextTurn(b)
		: b;
}

export function fire(b: Battle, aim: Aim): Battle {
	if (
		b.phase !== "aim" ||
		!(aim.power > 0 && aim.power <= 1) ||
		!Number.isFinite(aim.x + aim.y) ||
		Math.abs(Math.hypot(aim.x, aim.y) - 1) > 1e-6
	)
		return b;
	const t = b.tanks[b.active];
	if (!t || !(Number(t.ammo[b.weapon]) > 0)) return b;
	const speed = 910 * aim.power;
	const origin = { x: t.x, y: t.y - 25 };
	return {
		...b,
		phase: "flight",
		notice: "",
		practice: b.practice && {
			...b.practice,
			shots: b.practice.shots + 1,
			last: { origin, aim },
		},
		tanks: b.tanks.map((tank, i) =>
			i !== b.active
				? tank
				: {
						...tank,
						ammo: tank.ammo.map((n, j) => (j === b.weapon ? n - 1 : n)),
					},
		),
		shell: { ...origin, vx: speed * aim.x, vy: speed * aim.y },
	};
}

function impact(
	b: Battle,
	hit?: Point,
	direct = -1,
	targetHit = false,
): Battle {
	const result: Battle = {
		...b,
		phase: "settle",
		shell: undefined,
		hit,
		delay: 0.85,
	};
	if (b.practice?.last) {
		result.practice = {
			...b.practice,
			hits: b.practice.hits + (targetHit ? 1 : 0),
			last: { ...b.practice.last, impact: hit },
		};
	}
	if (!hit) return { ...result, notice: "砲弾が場外に出ました" };
	if (b.weapon === 3) {
		const x = Math.round(hit.x),
			y = Math.floor(hit.y / CELL) * CELL;
		if (!landable(b.ground, x, y) || solid(b.ground, x, y - CELL))
			return {
				...result,
				notice: targetHit
					? "標的に命中しました。ここにはワープできません"
					: "ワープできない場所です",
			};
		return collect({
			...result,
			notice: "着弾地点へワープしました",
			tanks: b.tanks.map((t, i) => (i === b.active ? { ...t, x, y } : t)),
		});
	}
	return {
		...blast(result, hit, b.weapon, b.active, direct),
		notice: targetHit ? "標的に命中しました" : "",
	};
}

function blast(
	b: Battle,
	hit: Point,
	index: number,
	owner: number,
	direct: number,
	mine = false,
): Battle {
	const weapon = weapons[index] ?? weapons[0];
	const multiplier =
		!mine && b.tanks[owner]?.character === "strayCat" ? 1.2 : 1;
	const tanks = b.tanks.map((t, i) => {
		if (!isAlive(t)) return t;
		const dx = t.x - hit.x,
			dy = t.y - 20 - hit.y;
		const strength = Math.max(0, 1 - Math.hypot(dx, dy) / (2 * TANK));
		const damage = Math.round(
			weapon.damage * multiplier * (direct === i ? 1 : strength),
		);
		const force = index === 2 ? strength : 0;
		return {
			...t,
			hp: b.practice ? t.hp : Math.max(0, t.hp - damage),
			vx: t.vx + Math.sign(dx) * 350 * force,
			vy: t.vy - 280 * force,
		};
	});
	const ground = b.ground.slice();
	const radius = weapon.radius * TANK;
	for (
		let y = Math.max(0, Math.ceil((hit.y - radius) / CELL) * CELL);
		y < HEIGHT && y <= hit.y + radius;
		y += CELL
	) {
		const half = Math.sqrt(radius ** 2 - (y - hit.y) ** 2);
		const left = Math.max(0, Math.ceil((hit.x - half) / CELL));
		const right = Math.min(columns, Math.floor((hit.x + half) / CELL) + 1);
		ground.fill(0, (y / CELL) * columns + left, (y / CELL) * columns + right);
	}
	return {
		...b,
		ground,
		tanks,
		items: b.items.filter((p) => solid(ground, p.x, p.y)),
	};
}

export function placeMine(b: Battle, owner = b.active): Battle {
	const t = b.tanks[owner];
	if (
		!t ||
		!isAlive(t) ||
		t.character !== "fox" ||
		!t.minesLeft ||
		t.vy !== 0 ||
		!solid(b.ground, t.x, t.y) ||
		b.mines?.some((m) => Math.hypot(m.x - t.x, m.y - t.y) < 18)
	)
		return b;
	return {
		...b,
		mines: [...(b.mines ?? []), { x: t.x, y: t.y, owner, armed: false }],
		tanks: b.tanks.map((tank, i) =>
			i === owner ? { ...tank, minesLeft: (t.minesLeft ?? 0) - 1 } : tank,
		),
	};
}

function applyHazards(b: Battle): Battle {
	let result = b;
	const water = b.water;
	if (water !== undefined) {
		result = {
			...result,
			tanks: result.tanks.map((t) =>
				t.y >= water && t.hp > 0 ? { ...t, hp: 0 } : t,
			),
			items: result.items.filter((item) => item.y < water),
			mines: result.mines?.filter((m) => m.y < water),
		};
	}
	if (!result.mines?.length) return result;
	for (const mine of result.mines) {
		if (!solid(result.ground, mine.x, mine.y)) continue;
		const touching = (t: Tank) =>
			isAlive(t) &&
			Math.abs(t.x - mine.x) <= TANK / 2 &&
			Math.abs(t.y - mine.y) < 6;
		const owner = result.tanks[mine.owner];
		if (!mine.armed && owner && touching(owner)) continue;
		const contact = result.tanks.findIndex(touching);
		if (contact < 0) {
			if (!mine.armed)
				result = {
					...result,
					mines: result.mines?.map((m) =>
						m === mine ? { ...m, armed: true } : m,
					),
				};
			continue;
		}
		result = blast(
			{
				...result,
				mines: result.mines?.filter((m) => m !== mine),
				hit: mine,
				notice: "地雷が爆発しました",
			},
			mine,
			0,
			mine.owner,
			contact,
			true,
		);
	}
	return {
		...result,
		mines: result.mines?.filter((m) => solid(result.ground, m.x, m.y)),
	};
}

type Collision = { hit?: Point; direct?: number; targetHit?: boolean };
function trace(b: Battle, s: Body, owner: number): Body | Collision {
	const vy = s.vy + gravity * STEP;
	const vx = s.vx + windAcceleration(b.wind) * STEP;
	// 1格子より細かく調べ、薄い地面の通り抜けを防ぐ。
	const samples = Math.ceil(Math.hypot(vx, vy) * STEP) || 1;
	for (let i = 1; i <= samples; i++) {
		const x = s.x + (vx * STEP * i) / samples;
		const y = s.y + (vy * STEP * i) / samples;
		if (x < 0 || x >= WIDTH || y >= HEIGHT) return {};
		const target = b.practice?.target;
		if (target && Math.hypot(x - target.x, y - target.y) <= TARGET_RADIUS)
			return { hit: { x, y }, targetHit: true };
		const direct = b.tanks.findIndex(
			(t, id) =>
				isAlive(t) &&
				(id !== owner || (vy > 0 && s.vy >= 0 && s.y < t.y - 38)) &&
				Math.abs(x - t.x) <= TANK / 2 &&
				y >= t.y - 38 &&
				y <= t.y,
		);
		if (solid(b.ground, x, y) || direct >= 0) return { hit: { x, y }, direct };
	}
	return { x: s.x + vx * STEP, y: s.y + vy * STEP, vx, vy };
}

function fly(b: Battle): Battle {
	const s = b.shell;
	if (!s) return b;
	const after = trace(b, s, b.active);
	return "vx" in after
		? { ...b, shell: after }
		: impact(b, after.hit, after.direct, after.targetHit);
}

export function fireVolley(
	b: Battle,
	shots: readonly ({ weapon: number; aim: Aim } | undefined)[],
): Battle {
	const shells: Flight[] = [];
	let tanks = b.tanks;
	for (const [owner, shot] of shots.entries()) {
		const tank = tanks[owner];
		if (!shot || !tank || !isAlive(tank) || !solid(b.ground, tank.x, tank.y))
			continue;
		const fired = fire(
			{ ...b, tanks, active: owner, phase: "aim", weapon: shot.weapon },
			shot.aim,
		);
		if (!fired.shell) continue;
		shells.push({ ...fired.shell, owner, weapon: shot.weapon });
		tanks = fired.tanks;
	}
	return {
		...b,
		tanks,
		shells,
		phase: shells.length ? "flight" : "settle",
		delay: shells.length ? 0 : 0.2,
		notice: "",
	};
}

function flyVolley(b: Battle): Battle {
	const shells: Flight[] = [];
	const impacts: { shell: Flight; contact: Collision }[] = [];
	for (const shell of b.shells ?? []) {
		const contact = trace(b, shell, shell.owner);
		if ("vx" in contact) shells.push({ ...shell, ...contact });
		else if (contact.hit) impacts.push({ shell, contact });
	}
	let next: Battle = { ...b, shells };
	for (const { shell, contact } of impacts.filter(
		(v) => v.shell.weapon === 3,
	)) {
		next = {
			...impact({ ...next, active: shell.owner, weapon: 3 }, contact.hit),
			active: b.active,
			weapon: b.weapon,
			shells,
		};
	}
	// 先に転位を反映し、移動前の車体への直撃は取り消す。
	for (const { shell, contact } of impacts.filter(
		(v) => v.shell.weapon !== 3,
	)) {
		const hit = contact.hit;
		if (!hit) continue;
		const direct = contact.direct ?? -1,
			tank = next.tanks[direct];
		const struck =
			tank &&
			Math.abs(tank.x - hit.x) <= TANK / 2 &&
			tank.y >= hit.y &&
			tank.y - 38 <= hit.y;
		next = {
			...blast(next, hit, shell.weapon, shell.owner, struck ? direct : -1),
			hit,
		};
	}
	const moves = moveGroup(next, [], [], []);
	return {
		...moves.battle,
		phase: shells.length ? "flight" : "settle",
		delay: shells.length ? 0 : 0.85,
	};
}

export function moveGroup(
	b: Battle,
	directions: readonly Direction[],
	spent: readonly number[],
	budgets: readonly number[],
	interact = true,
) {
	const travel = b.tanks.map((_, i) => spent[i] ?? 0);
	const tanks = b.tanks.map((tank, id) => {
		if (!isAlive(tank)) return tank;
		let { x, y, vy, vx } = tank;
		const direction = directions[id] ?? 0;
		const used = travel[id] ?? 0;
		const maxTravel = TANK * movementRange(budgets[id] ?? 0);
		if (vy < 0) {
			const ny = y + vy * STEP;
			if (solid(b.ground, x, ny - 38)) vy = 0;
			else y = ny;
		}
		if (vx) {
			const nx = Math.max(TANK / 2, Math.min(WIDTH - TANK / 2, x + vx * STEP));
			if (!solid(b.ground, nx, y - 2)) x = nx;
			else vx = 0;
		}
		if (direction && solid(b.ground, x, y)) {
			const dx =
				direction * Math.min(120 * STEP, Math.max(0, maxTravel - used));
			const nx = x + dx;
			if (dx && nx >= TANK / 2 && nx <= WIDTH - TANK / 2) {
				// 格子の段差を含め、前方8pxの高低差で登坂を判定する。
				const ahead = nx + direction * 8;
				if (!solid(b.ground, ahead, y - 6) && !solid(b.ground, nx, y - 4)) {
					if (solid(b.ground, nx, y - 1)) y -= CELL;
					if (!solid(b.ground, nx, y) && solid(b.ground, nx, y + CELL))
						y += CELL;
					x = nx;
					travel[id] = used + Math.abs(dx);
				}
			}
		}
		if (vy < 0 || !solid(b.ground, x, y)) {
			const rising = vy < 0;
			vy += gravity * STEP;
			if (rising) return { ...tank, x, y, vx, vy };
			const end = y + vy * STEP;
			while (y < end && y < HEIGHT && !solid(b.ground, x, y))
				y = Math.min(end, Math.floor(y) + 1);
		}
		if (solid(b.ground, x, y)) vy = 0;
		return { ...tank, x, y, vy, vx: vy === 0 ? 0 : vx };
	});
	const moved = { ...b, tanks };
	return { battle: interact ? collect(applyHazards(moved)) : moved, travel };
}

export function tick(b: Battle, direction: Direction = 0): Battle {
	if (b.phase === "flight") return b.shells ? flyVolley(b) : fly(b);
	if (b.phase === "out" || b.phase === "aim") return b;
	if (!direction && b.phase === "move" && !airborne(b)) return b;
	const directions: Direction[] = [],
		spent: number[] = [],
		budgets: number[] = [];
	directions[b.active] = b.phase === "move" ? direction : 0;
	spent[b.active] = b.travel;
	budgets[b.active] = b.fuel;
	const { battle, travel } = moveGroup(b, directions, spent, budgets);
	const updated = { ...battle, travel: travel[b.active] ?? b.travel };
	if (battleEnded(updated) && (!b.rules || !airborne(updated)))
		return { ...updated, phase: "out" };
	if (b.phase !== "settle") return updated;
	updated.delay = Math.max(0, b.delay - STEP);
	return updated.delay === 0 && !airborne(updated)
		? nextTurn({ ...updated, shells: undefined })
		: updated;
}

export function fuelLeft(b: Battle) {
	return Math.max(
		0,
		Math.ceil(
			b.fuel - (b.travel * BASE_FUEL) / (TANK * movementRange(BASE_FUEL)),
		),
	);
}
