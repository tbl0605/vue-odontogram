import type { App, Plugin } from "vue";
import Odontogram from "./components/Odontogram.vue";
import {
	getArchHeight,
	getChartWidth,
	getViewBox,
	VIEW_PADDING,
} from "./getViewBox";
import { LABEL_PADDING } from "./data";
import {
	getDefaultLocale,
	getLabels,
	localeCodes,
	locales,
	odontogramLocale,
	resolveLabels,
	setDefaultLocale,
} from "./labels";
import type { Locale } from "./types";
import "./styles.css";

export {
	LABEL_PADDING,
	VIEW_PADDING,
	Odontogram,
	locales,
	localeCodes,
	getLabels,
	resolveLabels,
	getDefaultLocale,
	setDefaultLocale,
	odontogramLocale,
	getArchHeight,
	getChartWidth,
	getViewBox,
};
export type * from "./types";

export default Odontogram;

export interface VueOdontogramOptions {
	/** Sets the shared default locale (`setDefaultLocale` / `odontogramLocale`). */
	locale?: Locale;
}

export const VueOdontogram: Plugin = {
	install(app: App, options: VueOdontogramOptions = {}) {
		if (options.locale) {
			setDefaultLocale(options.locale);
		}
		app.component("Odontogram", Odontogram);
	},
};
