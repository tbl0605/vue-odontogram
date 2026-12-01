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
import {
	convertFDIToNotation,
	convertToothNotation,
	getToothDetail,
	getToothNotations,
	getToothType,
	parseToothToFdi,
} from "./utils";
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
	convertFDIToNotation,
	convertToothNotation,
	getToothDetail,
	getToothNotations,
	getToothType,
	parseToothToFdi,
};
export type * from "./types";
export type { ConvertToothNotationOptions } from "./utils";

export default Odontogram;

export interface OdontogramPluginOptions {
	/** Sets the shared default locale (`setDefaultLocale` / `odontogramLocale`). */
	locale?: Locale;
}

export const OdontogramPlugin: Plugin = {
	install(app: App, options: OdontogramPluginOptions = {}) {
		if (options.locale) {
			setDefaultLocale(options.locale);
		}
		app.component("Odontogram", Odontogram);
	},
};
