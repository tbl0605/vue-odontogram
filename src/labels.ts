import { ref } from "vue";
import localesJson from "./locales.json";
import type { Locale, OdontogramLabels } from "./types";

/** Built-in label sets. Frozen so consumers cannot mutate shared state. */
export const locales: Readonly<Record<Locale, OdontogramLabels>> = Object.freeze(
	localesJson as Record<Locale, OdontogramLabels>,
);

/** Reactive so mounted odontograms without a `locale` prop update on change. */
const defaultLocale = ref<Locale>("en");

/** Global default locale used when an `<Odontogram>` has no `locale` prop. */
export function setDefaultLocale(locale: Locale): void {
	if (!(locale in locales)) {
		throw new Error(
			`Unknown locale "${locale}". Available: ${Object.keys(locales).join(", ")}`,
		);
	}
	defaultLocale.value = locale;
}

export function getDefaultLocale(): Locale {
	return defaultLocale.value;
}

/** Resolve the label set for a locale (falls back to the global default). */
export function getLabels(locale?: Locale): OdontogramLabels {
	const code = locale && locale in locales ? locale : defaultLocale.value;
	return locales[code];
}

/**
 * Merge a partial override onto a locale's labels.
 * Nested `palmerQuadrants` / `toothTypes` are merged, not replaced wholesale.
 */
export function resolveLabels(
	locale?: Locale,
	overrides?: Partial<OdontogramLabels>,
): OdontogramLabels {
	const base = getLabels(locale);
	if (!overrides) {
		return base;
	}
	return {
		...base,
		...overrides,
		palmerQuadrants: {
			...base.palmerQuadrants,
			...overrides.palmerQuadrants,
		},
		toothTypes: {
			...base.toothTypes,
			...overrides.toothTypes,
		},
	};
}
