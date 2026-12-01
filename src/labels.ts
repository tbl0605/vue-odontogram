import { ref, type Ref } from "vue";
import localesJson from "./locales.json";
import type { Locale, OdontogramLabels, OdontogramLabelsOverride } from "./types";

function freezeLabels(labels: OdontogramLabels): OdontogramLabels {
	Object.freeze(labels.palmerQuadrants);
	if (labels.toothTypes) {
		Object.freeze(labels.toothTypes);
	}
	return Object.freeze(labels);
}

// Ensures every JSON locale matches `OdontogramLabels` (no opaque cast).
const rawLocales: { [K in Locale]: OdontogramLabels } = localesJson;

const builtIn = Object.fromEntries(
	(Object.keys(rawLocales) as Locale[]).map((code) => [
		code,
		freezeLabels(rawLocales[code]),
	]),
) as { [K in Locale]: OdontogramLabels };

/** Built-in label sets (deep-frozen), keyed like `locales.json`. */
export const locales: Readonly<{ [K in Locale]: OdontogramLabels }> =
	Object.freeze(builtIn);

/** Locale codes from `locales.json`, in stable alphabetical order. */
export const localeCodes: readonly Locale[] = Object.freeze(
	(Object.keys(locales) as Locale[]).sort(),
);

/**
 * Reactive default locale. Prefer `setDefaultLocale` / `getDefaultLocale`,
 * or bind `odontogramLocale.value` for a language switcher.
 */
export const odontogramLocale: Ref<Locale> = ref(
	("en" in locales ? "en" : localeCodes[0]) as Locale,
);

/** Global default locale used when an `<Odontogram>` has no `locale` prop. */
export function setDefaultLocale(locale: Locale): void {
	if (!(locale in locales)) {
		throw new Error(
			`Unknown locale "${locale}". Available: ${localeCodes.join(", ")}`,
		);
	}
	odontogramLocale.value = locale;
}

export function getDefaultLocale(): Locale {
	return odontogramLocale.value;
}

/** Resolve the label set for a locale (falls back to the global default). */
export function getLabels(locale?: Locale): OdontogramLabels {
	const code = locale && locale in locales ? locale : odontogramLocale.value;
	return locales[code];
}

/**
 * Merge a partial override onto a locale's labels.
 * Nested `palmerQuadrants` / `toothTypes` are merged, not replaced wholesale.
 */
export function resolveLabels(
	locale?: Locale,
	overrides?: OdontogramLabelsOverride,
): OdontogramLabels {
	const base = getLabels(locale);
	if (!overrides) {
		return base;
	}

	const palmerQuadrants = overrides.palmerQuadrants
		? Object.freeze({
				...base.palmerQuadrants,
				...overrides.palmerQuadrants,
			})
		: base.palmerQuadrants;

	const toothTypes =
		base.toothTypes || overrides.toothTypes
			? Object.freeze({
					...base.toothTypes,
					...overrides.toothTypes,
				})
			: undefined;

	return {
		...base,
		...overrides,
		palmerQuadrants,
		toothTypes,
	};
}
