import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import Odontogram from "../src/components/Odontogram.vue";
import { getChartWidth, getViewBox } from "../src/getViewBox";
import { OdontogramPlugin } from "../src/index";
import {
	getDefaultLocale,
	getLabels,
	localeCodes,
	resolveLabels,
	setDefaultLocale,
} from "../src/labels";
import {
	convertFDIToNotation,
	convertToothNotation,
	getToothDetail,
	getToothNotations,
	getToothType,
	mapToCssVars,
	parseToothToFdi,
} from "../src/utils";

afterEach(() => {
	setDefaultLocale("en");
});

describe("Odontogram", () => {
	it("renders all permanent teeth by default", () => {
		const wrapper = mount(Odontogram);

		expect(
			wrapper.get('[role="listbox"][aria-label="Odontogram"]'),
		).toBeTruthy();

		expect(wrapper.findAll('[role="option"]')).toHaveLength(32);
	});

	it("renders the tooth numbers in the selected notation", () => {
		const wrapper = mount(Odontogram, {
			props: { showNumbers: true, notation: "Universal" },
		});

		expect(wrapper.findAll("text")).toHaveLength(32);
		expect(wrapper.findAll("text")[0].text()).toBe("8");

		expect(wrapper.get("text").classes()).toContain("odontogram-number");

		// Hidden by default.
		const hidden = mount(Odontogram);
		expect(hidden.findAll("text")).toHaveLength(0);
	});

	it("places the tooth numbers inside by default or outside the teeth", () => {
		const transform = (numberPosition?: "inside" | "outside") =>
			mount(Odontogram, { props: { showNumbers: true, numberPosition } })
				.get("text")
				.attributes("transform");

		expect(transform()).toContain("translate(181 73)");
		expect(transform("outside")).toContain("translate(173 -14)");

		// Room is only added around the view box when the numbers are outside.
		const viewBox = (props: object) =>
			mount(Odontogram, { props }).get("svg").attributes("viewBox");

		expect(viewBox({ showNumbers: true })).toBe("-24 -24 457 742");
		expect(viewBox({ numberPosition: "outside" })).toBe("-24 -24 457 742");
		expect(viewBox({ showNumbers: true, numberPosition: "outside" })).toBe(
			"-30 -30 469 754",
		);
		expect(
			viewBox({ showNumbers: true, numberPosition: "outside", showHalf: "upper" }),
		).toBe("-30 -30 469 377");
		expect(
			viewBox({ showNumbers: true, numberPosition: "outside", showHalf: "lower" }),
		).toBe("-30 347 469 377");
	});

	it("displays Palmer as text or as grid corner symbols", () => {
		const texts = (palmerStyle?: "text" | "symbol") =>
			mount(Odontogram, {
				props: { showNumbers: true, notation: "Palmer", palmerStyle },
			})
				.findAll("text")
				.map((text) => text.text());

		expect(texts()[0]).toBe("1UR");
		expect(texts("symbol").filter((t) => t.includes("⌋"))).toHaveLength(8);
		expect(texts("symbol")[0]).toBe("1⌋");
		expect(texts("symbol")[8]).toBe("⌊1");
		expect(convertFDIToNotation("teeth-31", "Palmer", "symbol")).toBe("⌈1");
		expect(convertFDIToNotation("teeth-41", "Palmer", "symbol")).toBe("1⌉");
	});

	it("translates the Palmer text but not the emitted Palmer notation", () => {
		const wrapper = mount(Odontogram, {
			props: { showNumbers: true, notation: "Palmer", locale: "fr" },
		});
		const numbers = wrapper.findAll("text").map((text) => text.text());

		expect(numbers[0]).toBe("1SD");
		expect(numbers[8]).toBe("1SG");
		expect(convertFDIToNotation("teeth-31", "Palmer")).toBe("1LL");
		expect(
			convertFDIToNotation(
				"teeth-31",
				"Palmer",
				"text",
				getLabels("fr").palmerQuadrants,
			),
		).toBe("1IG");
		expect(
			convertFDIToNotation(
				"teeth-11",
				"Palmer",
				"text",
				getLabels("de").palmerQuadrants,
			),
		).toBe("1OR");
		expect(
			convertFDIToNotation(
				"teeth-21",
				"Palmer",
				"text",
				getLabels("es").palmerQuadrants,
			),
		).toBe("1SI");
		// The notations of the tooth details are always the corner symbols.
		expect(getToothNotations("teeth-31").palmer).toBe("⌈1");
	});

	it("numbers the teeth of the lower half correctly", () => {
		const wrapper = mount(Odontogram, {
			props: { showNumbers: true, showHalf: "lower" },
		});
		const numbers = wrapper.findAll("text").map((text) => text.text());

		expect(numbers[0]).toBe("41");
		expect(numbers[8]).toBe("31");
		expect(wrapper.find('[class~="teeth-31"]').exists()).toBe(true);
	});

	it("draws the FDI quadrants 4 and 3 on the left and right of the lower row", () => {
		const wrapper = mount(Odontogram);
		const transform = (id: string) =>
			wrapper.get(`[class~="${id}"]`).element.parentElement?.getAttribute(
				"transform",
			);

		// Quadrant 4 is on the left (not mirrored horizontally), like quadrant 1.
		expect(transform("teeth-41")).toContain("scale(1, -1)");
		expect(transform("teeth-31")).toContain("scale(-1, -1)");
	});

	it("displays the texts in English by default and accepts locale / custom labels", async () => {
		const english = mount(Odontogram);
		expect(english.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogram",
		);
		expect(english.get('[class~="teeth-11"]').attributes("aria-label")).toBe(
			"Tooth 11",
		);

		const french = mount(Odontogram, {
			props: {
				locale: "fr",
				teethConditions: [
					{ label: "Carie", teeth: [], outlineColor: "#000", fillColor: "#f00" },
				],
				showLabels: true,
			},
		});
		// `locale` must be a declared runtime prop (not a fallthrough attr).
		expect(french.props("locale")).toBe("fr");
		expect(french.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogramme",
		);
		expect(french.get('[class~="teeth-11"]').attributes("aria-label")).toBe(
			"Dent 11",
		);
		expect(french.get("ul").attributes("aria-label")).toBe(
			getLabels("fr").legend,
		);

		await french.get('[class~="teeth-11"]').trigger("mouseenter");
		const tooltip = french.get('[role="tooltip"]').text();
		expect(tooltip).toContain("Dent: 11");
		expect(tooltip).toContain("Type: Incisive centrale");

		setDefaultLocale("fr");
		expect(getDefaultLocale()).toBe("fr");
		const fromDefault = mount(Odontogram);
		expect(fromDefault.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogramme",
		);

		// Global locale is reactive for already-mounted instances without `locale`.
		const live = mount(Odontogram);
		expect(live.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogramme",
		);
		setDefaultLocale("en");
		await live.vm.$nextTick();
		expect(live.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogram",
		);

		const overridden = mount(Odontogram, {
			props: {
				locale: "fr",
				showNumbers: true,
				notation: "Palmer",
				labels: { tooth: "Piece", palmerQuadrants: { "1": "XX" } },
			},
		});
		expect(overridden.get('[class~="teeth-11"]').attributes("aria-label")).toBe(
			"Piece 11",
		);
		const palmer = overridden.findAll("text").map((text) => text.text());
		// Nested palmer overrides merge; other quadrants stay French.
		expect(palmer[0]).toBe("1XX");
		expect(palmer[8]).toBe("1SG");

		expect(localeCodes.length).toBeGreaterThan(0);
		expect(localeCodes).toContain("en");
		expect(localeCodes).toContain("fr");
		expect(resolveLabels("en", { tooth: "Unit" }).toothTypes).toBeUndefined();
		expect(resolveLabels("fr", { tooth: "Piece" }).toothTypes?.["Canine"]).toBe(
			"Canine",
		);

		// Plugin locale and setDefaultLocale share the same reactive ref.
		const withPlugin = mount(Odontogram, {
			global: { plugins: [[OdontogramPlugin, { locale: "de" }]] },
		});
		expect(withPlugin.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogramm",
		);
		setDefaultLocale("it");
		await withPlugin.vm.$nextTick();
		expect(withPlugin.get("[role=listbox]").attributes("aria-label")).toBe(
			"Odontogramma",
		);
	});

	it("shrinks the view box for a partial dentition", () => {
		const wrapper = mount(Odontogram, { props: { maxTeeth: 5 } });

		expect(wrapper.get("svg").attributes("viewBox")).toBe("3 -24 403 362");
		expect(getViewBox("circle", "full")).toBe("-24 -24 457 742");
		expect(wrapper.html()).toContain("translate(0, -380) scale(1, -1)");

		// The width follows the number of teeth too, in the rows layout as well.
		const rows = (maxTeeth: number) =>
			mount(Odontogram, { props: { layout: "square", maxTeeth } })
				.get("svg")
				.attributes("viewBox");
		expect(rows(8)).toBe("-24 -24 948 198");
		expect(rows(5)).toBe("154 -24 592 198");
		expect(getChartWidth("square", 5)).toBe(544);
	});

	it("accepts a custom arch height and chart width", () => {
		const wrapper = mount(Odontogram, {
			props: { archHeight: 200, chartWidth: 309 },
		});

		expect(wrapper.get("svg").attributes("viewBox")).toBe("26 -24 357 448");
	});

	it("renders only upper or lower halves when requested", () => {
		const upper = mount(Odontogram, {
			props: { showHalf: "upper" },
		});
		expect(upper.findAll('[role="option"]')).toHaveLength(16);

		const lower = mount(Odontogram, {
			props: { showHalf: "lower" },
		});
		expect(lower.findAll('[role="option"]')).toHaveLength(16);
	});

	it("respects maxTeeth for each quadrant", () => {
		const wrapper = mount(Odontogram, {
			props: { maxTeeth: 5 },
		});
		expect(wrapper.findAll('[role="option"]')).toHaveLength(20);
	});

	it("toggles selection and emits detailed change payload", async () => {
		const onChange = vi.fn();

		const wrapper = mount(Odontogram, {
			props: {
				readOnly: false,
				onChange,
			},
		});

		const tooth = wrapper.get('[role="option"][aria-label="Tooth 11"]');

		await tooth.trigger("click");

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenLastCalledWith([
			{
				id: "teeth-11",
				notations: {
					fdi: "11",
					universal: "8",
					palmer: "1⌋",
				},
				type: "Central Incisor",
			},
		]);

		const hiddenInput = wrapper.get('input[type="hidden"][name="teeth"]');
		expect((hiddenInput.element as HTMLInputElement).value).toBe(
			JSON.stringify(["teeth-11"]),
		);

		await tooth.trigger("click");

		expect(onChange).toHaveBeenCalledTimes(2);
		expect(onChange).toHaveBeenLastCalledWith([]);
	});

	it("limits selection to one tooth in singleSelect mode", async () => {
		const onChange = vi.fn();

		const wrapper = mount(Odontogram, {
			props: {
				singleSelect: true,
				readOnly: false,
				onChange,
			},
		});

		expect(
			wrapper.get('[role="listbox"][aria-label="Odontogram"]').attributes(
				"aria-multiselectable",
			),
		).toBe("false");

		const tooth11 = wrapper.get('[role="option"][aria-label="Tooth 11"]');
		const tooth12 = wrapper.get('[role="option"][aria-label="Tooth 12"]');

		await tooth11.trigger("click");
		expect(tooth11.attributes("aria-selected")).toBe("true");
		expect(tooth12.attributes("aria-selected")).toBe("false");

		await tooth12.trigger("click");
		expect(tooth11.attributes("aria-selected")).toBe("false");
		expect(tooth12.attributes("aria-selected")).toBe("true");

		const hiddenInput = wrapper.get('input[type="hidden"][name="teeth"]');
		expect((hiddenInput.element as HTMLInputElement).value).toBe(
			JSON.stringify(["teeth-12"]),
		);
		expect(onChange).toHaveBeenLastCalledWith([
			expect.objectContaining({ id: "teeth-12" }),
		]);

		await tooth12.trigger("click");
		expect((hiddenInput.element as HTMLInputElement).value).toBe(
			JSON.stringify([]),
		);
		expect(onChange).toHaveBeenLastCalledWith([]);
	});

	it("keeps only first defaultSelected tooth in singleSelect mode", () => {
		const wrapper = mount(Odontogram, {
			props: {
				singleSelect: true,
				defaultSelected: ["teeth-11", "teeth-12"],
			},
		});

		expect(
			wrapper.get('[role="option"][aria-label="Tooth 11"]').attributes(
				"aria-selected",
			),
		).toBe("true");
		expect(
			wrapper.get('[role="option"][aria-label="Tooth 12"]').attributes(
				"aria-selected",
			),
		).toBe("false");
	});

	it("supports keyboard selection with Enter and Space", async () => {
		const wrapper = mount(Odontogram);

		const tooth = wrapper.get('[role="option"][aria-label="Tooth 12"]');

		await tooth.trigger("keydown", { key: "Enter" });
		expect(tooth.attributes("aria-selected")).toBe("true");

		await tooth.trigger("keydown", { key: " " });
		expect(tooth.attributes("aria-selected")).toBe("false");
	});

	it("does not render tooltip when showTooltip is false", async () => {
		const wrapper = mount(Odontogram, {
			props: { showTooltip: false },
		});

		const tooth = wrapper.get('[role="option"][aria-label="Tooth 11"]');

		await tooth.trigger("mouseenter");

		expect(wrapper.find('[role="tooltip"]').exists()).toBe(false);
	});

	it("supports v-model:selected two-way binding", async () => {
		const wrapper = mount(Odontogram, {
			props: {
				selected: [],
				"onUpdate:selected": (value: string[]) =>
					wrapper.setProps({ selected: value }),
			},
		});

		const tooth = wrapper.get('[role="option"][aria-label="Tooth 11"]');
		await tooth.trigger("click");

		expect(wrapper.props("selected")).toEqual(["teeth-11"]);

		await tooth.trigger("click");
		expect(wrapper.props("selected")).toEqual([]);
	});

	it("renders custom tooltip slot content", async () => {
		const wrapper = mount(Odontogram, {
			attachTo: document.body,
			slots: {
				tooltip: ({ payload }: { payload?: { notations: { fdi: string } } }) =>
					`Custom ${payload?.notations.fdi}`,
			},
		});

		const tooth = wrapper.get('[role="option"][aria-label="Tooth 11"]');
		await tooth.trigger("mouseenter");
		await flushPromises();

		expect(wrapper.find(".odontogram-tooltip").text()).toContain("Custom 11");

		wrapper.unmount();
	});
});

describe("notation helpers", () => {
	it("converts FDI notation to Universal and Palmer", () => {
		expect(convertFDIToNotation("teeth-21", "Universal")).toBe("9");
		expect(convertFDIToNotation("teeth-21", "Palmer")).toBe("1UL");
		expect(convertFDIToNotation("teeth-21", "FDI")).toBe("21");
	});

	it("converts between FDI, Universal and Palmer", () => {
		expect(convertToothNotation(16, "FDI", "Universal")).toBe("3");
		expect(convertToothNotation(3, "Universal", "FDI")).toBe("16");
		expect(convertToothNotation("teeth-11", "FDI", "Palmer")).toBe("1UR");
		expect(convertToothNotation("1UR", "Palmer", "FDI")).toBe("11");
		expect(convertToothNotation("1 SD", "Palmer", "FDI")).toBe("11");
		expect(
			convertToothNotation(11, "FDI", "Palmer", { palmerStyle: "symbol" }),
		).toBe("1⌋");
		expect(convertToothNotation("⌈1", "Palmer", "Universal")).toBe("24");
		expect(convertToothNotation(9, "Universal", "Palmer")).toBe("1UL");
		expect(
			convertToothNotation("1UR", "Palmer", "Palmer", {
				palmerStyle: "symbol",
			}),
		).toBe("1⌋");
		expect(parseToothToFdi("32", "Universal")).toBe("48");
		expect(convertToothNotation("99", "FDI", "Universal")).toBeUndefined();
		expect(convertToothNotation("x", "Palmer", "FDI")).toBeUndefined();
	});

	it("returns complete notation object", () => {
		expect(getToothNotations("teeth-48")).toEqual({
			fdi: "48",
			universal: "32",
			palmer: "8⌉",
		});
	});

	it("resolves anatomical tooth type and detail", () => {
		expect(getToothType("teeth-16")).toBe("First Molar");
		expect(getToothType(11)).toBe("Central Incisor");
		expect(getToothType("99")).toBe("Unknown");
		expect(getToothType("61")).toBe("Unknown");
		expect(getToothNotations(" Teeth-48 ")).toEqual({
			fdi: "48",
			universal: "32",
			palmer: "8⌉",
		});
		expect(getToothDetail("16")).toEqual({
			id: "teeth-16",
			type: "First Molar",
			notations: {
				fdi: "16",
				universal: "3",
				palmer: "6⌋",
			},
		});
	});

	it("maps provided colors to css variables", () => {
		expect(
			mapToCssVars({
				darkBlue: "#1",
				baseBlue: "#2",
			}),
		).toEqual({
			"--dark-blue": "#1",
			"--base-blue": "#2",
		});
	});
});

describe("Odontogram rendering", () => {
	it("re-renders only the teeth that changed", async () => {
		let updates = 0;
		const wrapper = mount(Odontogram, {
			global: {
				mixins: [
					{
						updated() {
							// biome-ignore lint/suspicious/noExplicitAny: reads the component name
							if ((this as any).$options.__name === "Tooth") {
								updates++;
							}
						},
					},
				],
			},
		});
		await flushPromises();
		updates = 0;

		const tooth = wrapper.get("g.teeth-11");
		await tooth.trigger("mouseenter");
		await tooth.trigger("mouseleave");
		// Hovering a tooth must not re-render the 32 teeth.
		expect(updates).toBe(0);

		await tooth.trigger("click");
		// Selecting a tooth re-renders only this tooth.
		expect(updates).toBe(1);
	});
});
