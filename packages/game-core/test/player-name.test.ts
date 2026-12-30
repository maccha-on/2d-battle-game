import { expect, it } from "vitest";
import { normalizePlayerName } from "../src/index.js";

it.each([
	["　あいうえおか　", "あいうえおか"],
	["ABCDEFGHIJKL", "ABCDEFGHIJKL"],
	["あいうえおAB", "あいうえおAB"],
	["あいうえおｶﾞ", "あいうえおｶﾞ"],
	["か\u3099", "が"],
	["あいうえおかき", undefined],
	["ABCDEFGHIJKLM", undefined],
	["あいうえおABC", undefined],
	["全角ＡＢＣＤＥ", undefined],
	["あ\tい", undefined],
	["　 ", undefined],
])("表示幅に応じて名前 %j を確認する", (input, expected) => {
	expect(normalizePlayerName(input)).toBe(expected);
});
