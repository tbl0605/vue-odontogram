import localesJson from "./locales.json";
import type { Locale, OdontogramLabels } from "./types";

export const locales = localesJson as Record<Locale, OdontogramLabels>;

let defaultLocale: Locale = "en";

/** Global default locale used when an `<Odontogram>` has no `locale` prop. */
export function setDefaultLocale(locale: Locale): void {
	if (!(locale in locales)) {
		throw new Error(
			`Unknown locale "${locale}". Available: ${Object.keys(locales).join(", ")}`,
		);
	}
	defaultLocale = locale;
}

export function getDefaultLocale(): Locale {
	return defaultLocale;
}

/** Resolve the label set for a locale (falls back to the global default). */
export function getLabels(locale?: Locale): OdontogramLabels {
	const code = locale && locale in locales ? locale : defaultLocale;
	return locales[code];
}
