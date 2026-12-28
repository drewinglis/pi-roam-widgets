import assert from "node:assert/strict";
import { it } from "node:test";
import { composeWidgets } from "../compose.ts";
import type { Widget } from "../contract.web.ts";

const widget = (part: string, order: number) => ({ part, order }) as Widget;

it("orders every plugin's widgets, and keeps the first of a name two add", () => {
	const reports: unknown[] = [];
	const table = [
		{ plugin: "a", value: [widget("a.late", 20), widget("a.tie", 10)] },
		{ plugin: "b", value: [widget("b.tie", 10), widget("a.late", 1)] },
	] as unknown as Parameters<typeof composeWidgets>[0];
	const composed = composeWidgets(table, { report: (problem) => reports.push(problem) });
	assert.deepEqual(
		composed.map(({ part, order }) => [part, order]),
		[
			["a.tie", 10],
			["b.tie", 10],
			["a.late", 20],
		],
	);
	assert.deepEqual(reports, [{ message: 'widget "a.late" is contributed twice', plugins: ["a", "b"] }]);
});
