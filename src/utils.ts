import { teethPaths } from "./data";
import { getLabels, locales } from "./labels";
import type {
	Notation,
	OdontogramColors,
	PalmerStyle,
	Placement,
	ToothDetail,
} from "./types";

/** Anatomical type by FDI tooth index within a quadrant (`"1"` … `"8"`). */
const toothTypeByName = new Map(
	teethPaths.map((tooth) => [tooth.name, tooth.type]),
);

/** Permanent teeth: FDI → Universal numbering. */
const FDI_TO_UNIVERSAL: Record<string, number> = {
	"11": 8,
	"12": 7,
	"13": 6,
	"14": 5,
	"15": 4,
	"16": 3,
	"17": 2,
	"18": 1,
	"21": 9,
	"22": 10,
	"23": 11,
	"24": 12,
	"25": 13,
	"26": 14,
	"27": 15,
	"28": 16,
	"31": 24,
	"32": 23,
	"33": 22,
	"34": 21,
	"35": 20,
	"36": 19,
	"37": 18,
	"38": 17,
	"41": 25,
	"42": 26,
	"43": 27,
	"44": 28,
	"45": 29,
	"46": 30,
	"47": 31,
	"48": 32,
};

const UNIVERSAL_TO_FDI: Record<string, string> = Object.fromEntries(
	Object.entries(FDI_TO_UNIVERSAL).map(([fdi, universal]) => [
		String(universal),
		fdi,
	]),
);

const PALMER_CORNER_TO_QUADRANT: Record<string, string> = {
	"⌋": "1",
	"⌊": "2",
	"⌈": "3",
	"⌉": "4",
};

const PALMER_QUADRANT_TO_CORNER: Record<string, string> = {
	"1": "⌋",
	"2": "⌊",
	"3": "⌈",
	"4": "⌉",
};

function normalizeToothId(tooth: string | number): string {
	return String(tooth)
		.trim()
		.replace(/^teeth-/i, "")
		.replace(/\s+/g, "");
}

function isFdiPermanent(num: string): boolean {
	return /^[1-4][1-8]$/.test(num);
}

/** Resolve a Palmer text abbreviation (UR, SD, …) to an FDI quadrant. */
function quadrantFromPalmerAbbr(
	abbr: string,
	preferred?: Record<string, string>,
): string | undefined {
	const upper = abbr.toUpperCase();
	const tables = [
		preferred,
		getLabels().palmerQuadrants,
		...Object.values(locales).map((labels) => labels.palmerQuadrants),
	];
	for (const table of tables) {
		if (!table) {
			continue;
		}
		for (const [quadrant, code] of Object.entries(table)) {
			if (code.toUpperCase() === upper) {
				return quadrant;
			}
		}
	}
	return undefined;
}

/**
 * Parse a tooth id written in `notation` into an FDI number (`"11"` … `"48"`).
 * Accepts `"teeth-11"`, `"11"`, or a number. Returns `undefined` if unknown.
 */
export function parseToothToFdi(
	tooth: string | number,
	notation: Notation,
	palmerQuadrants?: Record<string, string>,
): string | undefined {
	const raw = normalizeToothId(tooth);
	if (!raw) {
		return undefined;
	}

	if (notation === "FDI") {
		return isFdiPermanent(raw) ? raw : undefined;
	}

	if (notation === "Universal") {
		return UNIVERSAL_TO_FDI[raw];
	}

	// Palmer symbols: `1⌋` / `⌋1`, `⌊1`, `⌈1`, `1⌉`
	const rightSide = raw.match(/^([1-8])([⌋⌉])$/u);
	if (rightSide) {
		return `${PALMER_CORNER_TO_QUADRANT[rightSide[2]]}${rightSide[1]}`;
	}
	const leftSide = raw.match(/^([⌊⌈])([1-8])$/u);
	if (leftSide) {
		return `${PALMER_CORNER_TO_QUADRANT[leftSide[1]]}${leftSide[2]}`;
	}

	// Palmer text: `1UR`, `6SD`, …
	const text = raw.match(/^([1-8])([A-Za-z]+)$/);
	if (text) {
		const quadrant = quadrantFromPalmerAbbr(text[2], palmerQuadrants);
		return quadrant ? `${quadrant}${text[1]}` : undefined;
	}

	return undefined;
}

export interface ConvertToothNotationOptions {
	/** Palmer rendering when `to` is `"Palmer"` (default `"text"`). */
	palmerStyle?: PalmerStyle;
	/** Palmer text abbreviations (defaults to the active locale). */
	palmerQuadrants?: Record<string, string>;
}

/**
 * Convert a tooth number from one notation to another.
 * Returns `undefined` when the input cannot be parsed in `from`.
 *
 * Palmer text abbreviations that collide across locales (e.g. `UL`, `OR`)
 * are resolved with `palmerQuadrants`, then the active locale, then any locale.
 *
 * @example
 * convertToothNotation(16, "FDI", "Universal") // "3"
 * convertToothNotation(3, "Universal", "FDI") // "16"
 * convertToothNotation("1UR", "Palmer", "FDI") // "11"
 * convertToothNotation(11, "FDI", "Palmer", { palmerStyle: "symbol" }) // "1⌋"
 */
export function convertToothNotation(
	tooth: string | number,
	from: Notation,
	to: Notation,
	options: ConvertToothNotationOptions = {},
): string | undefined {
	const {
		palmerStyle = "text",
		palmerQuadrants = getLabels().palmerQuadrants,
	} = options;

	const fdi = parseToothToFdi(tooth, from, palmerQuadrants);
	if (!fdi) {
		return undefined;
	}
	return convertFDIToNotation(fdi, to, palmerStyle, palmerQuadrants);
}

export function mapToCssVars(colors: OdontogramColors) {
	const cssVars: Record<string, string> = {};

	if (colors.darkBlue) {
		cssVars["--dark-blue"] = colors.darkBlue;
	}
	if (colors.baseBlue) {
		cssVars["--base-blue"] = colors.baseBlue;
	}
	if (colors.lightBlue) {
		cssVars["--light-blue"] = colors.lightBlue;
	}

	return cssVars;
}

export function getToothNotations(fdi: string) {
	const num = normalizeToothId(fdi);
	const universal = convertFDIToNotation(num, "Universal");
	// Language independent, unlike the Palmer text.
	const palmer = convertFDIToNotation(num, "Palmer", "symbol");

	return {
		fdi: num,
		universal,
		palmer,
	};
}

/**
 * Anatomical tooth type for an FDI id (`"16"`, `"teeth-16"`, …).
 * Keys match `labels.toothTypes` (e.g. `"First Molar"`).
 */
export function getToothType(tooth: string | number): string {
	const fdi = normalizeToothId(tooth);
	if (!isFdiPermanent(fdi)) {
		return "Unknown";
	}
	return toothTypeByName.get(fdi.slice(1)) ?? "Unknown";
}

/** Same payload as the Odontogram `change` event for one tooth. */
export function getToothDetail(id: string): ToothDetail {
	const fdi = normalizeToothId(id);
	return {
		id: `teeth-${fdi}`,
		notations: getToothNotations(fdi),
		type: getToothType(fdi),
	};
}

export const placements: Record<
	Placement,
	(toothBox: DOMRect, margin: number) => { x: number; y: number }
> = {
	top: (t, m) => ({ x: t.left + t.width / 2, y: t.top - m }),
	"top-start": (t, m) => ({ x: t.left, y: t.top - m }),
	"top-end": (t, m) => ({ x: t.right, y: t.top - m }),
	bottom: (t, m) => ({ x: t.left + t.width / 2, y: t.bottom + m }),
	"bottom-start": (t, m) => ({ x: t.left, y: t.bottom + m }),
	"bottom-end": (t, m) => ({ x: t.right, y: t.bottom + m }),
	left: (t, m) => ({ x: t.left - m, y: t.top + t.height / 2 }),
	"left-start": (t, m) => ({ x: t.left - m, y: t.top }),
	"left-end": (t, m) => ({ x: t.left - m, y: t.bottom }),
	right: (t, m) => ({ x: t.right + m, y: t.top + t.height / 2 }),
	"right-start": (t, m) => ({ x: t.right + m, y: t.top }),
	"right-end": (t, m) => ({ x: t.right + m, y: t.bottom }),
};

//425, 55

export const quadrants: Array<{
	name: "first" | "second" | "third" | "fourth";
	transform: string;
	label: string;
}> = [
	{
		name: "first",
		transform: "",
		label: "Upper Right",
	},
	{
		name: "second",
		transform: "translate(840, 0) scale(-1, 1) translate(-55,0)",
		label: "Upper Left",
	},
	{
		name: "third",
		transform: "scale(1, -1) translate(0, -150)",
		label: "Lower Right",
	},
	{
		name: "fourth",
		transform: "translate(840, 0) scale(-1, -1) translate(-55,-150)",
		label: "Lower Left",
	},
];

export const oldquadrants: Array<{
	name: "first" | "second" | "third" | "fourth";
	transform: string;
	label: string;
}> = [
	{
		name: "first",
		transform: "",
		label: "Upper Right",
	},
	{
		name: "second",
		transform: "scale(-1, 1) translate(-409, 0)",
		label: "Upper Left",
	},
	{
		name: "third",
		transform: "scale(1, -1) translate(0, -694)",
		label: "Lower Right",
	},
	{
		name: "fourth",
		transform: "scale(-1, -1) translate(-409, -694)",
		label: "Lower Left",
	},
];

export function convertFDIToNotation(
	fdi: string,
	notation: Notation,
	palmerStyle: PalmerStyle = "text",
	palmerQuadrants: Record<string, string> = getLabels().palmerQuadrants,
) {
	const num = normalizeToothId(fdi);

	if (notation === "Universal") {
		return String(FDI_TO_UNIVERSAL[num] ?? num);
	}

	if (notation === "Palmer") {
		if (num.length < 2) {
			return num;
		}

		const quadrant = num[0];
		const tooth = num[1];
		if (palmerStyle === "symbol") {
			// Palmer grid corner: ⌋ upper right, ⌊ upper left, ⌉ lower right,
			// ⌈ lower left. It follows the number on the right side of the mouth
			// and precedes it on the left side.
			const corner = PALMER_QUADRANT_TO_CORNER[quadrant] ?? "";
			return quadrant === "1" || quadrant === "4"
				? `${tooth}${corner}`
				: `${corner}${tooth}`;
		}

		return `${tooth}${palmerQuadrants[quadrant] ?? ""}`;
	}

	return num;
}
