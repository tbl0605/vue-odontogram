export type Layout = "circle" | "square";
export type ShowHalf = "full" | "upper" | "lower";

export interface ViewBoxOptions {
	/** Teeth per quadrant, used to pick the default `archHeight` and `chartWidth`. */
	maxTeeth?: number;
	/** Height of one arch. The full chart is twice as high. */
	archHeight?: number;
	/** Width of the chart, cropped around its center (default: the teeth). */
	chartWidth?: number;
	/** Extra room around the chart (outer sides only). */
	padding?: number;
}

// Height of one arch of the "circle" layout for 1 to 8 teeth per quadrant.
const CIRCLE_ARCH_HEIGHTS = [87, 91, 108, 131, 157, 219, 275, 347];

export function getArchHeight(layout: Layout, maxTeeth = 8): number {
	return layout === "square" ? 75 : (CIRCLE_ARCH_HEIGHTS[Math.floor(maxTeeth) - 1] ?? 347);
}

const FULL_WIDTH = { circle: 409, square: 900 };

// Distance between the side of the chart and the outer edge of the last tooth,
// for 1 to 8 teeth per quadrant (the chart is symmetrical).
const SIDE_MARGINS = {
	circle: [152, 110, 72, 46, 27, 5, 0, 0],
	square: [379, 323, 273, 225, 178, 119, 58, 0],
};

export function getChartWidth(layout: Layout, maxTeeth = 8): number {
	const margin = SIDE_MARGINS[layout][Math.floor(maxTeeth) - 1] ?? 0;
	return FULL_WIDTH[layout] - 2 * margin;
}

export function getViewBox(
	layout: Layout,
	showHalf: ShowHalf,
	{
		maxTeeth,
		archHeight = getArchHeight(layout, maxTeeth),
		chartWidth = getChartWidth(layout, maxTeeth),
		padding = 0,
	}: ViewBoxOptions = {},
): string {
	const x = (FULL_WIDTH[layout] - chartWidth) / 2;

	// The padding is added on the outer sides only (not between the two arches).
	const top = showHalf === "lower" ? 0 : padding;
	const bottom = showHalf === "upper" ? 0 : padding;
	const y = showHalf === "lower" ? archHeight : 0;
	const height = showHalf === "full" ? archHeight * 2 : archHeight;
	return `${x - padding} ${y - top} ${chartWidth + 2 * padding} ${height + top + bottom}`;
}
