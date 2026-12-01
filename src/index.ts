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
	locales,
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
	getLabels,
	resolveLabels,
	getDefaultLocale,
	setDefaultLocale,
	getArchHeight,
	getChartWidth,
	getViewBox,
};
export type * from "./types";

export default Odontogram;

export interface VueOdontogramOptions {
	/** Global default locale for every `<Odontogram>` without a `locale` prop. */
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
