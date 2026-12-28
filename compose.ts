// How the widgets several plugins add become one list.

import type { ComposeContext, RegistryTable } from "@earendil-works/pi-roam/v1";
import type { Widget } from "./contract.web.ts";

export function composeWidgets(
	table: RegistryTable<readonly Widget[]>,
	{ report }: Pick<ComposeContext, "report">,
): readonly Widget[] {
	const byPart = new Map<string, { readonly widget: Widget; readonly plugin: string }>();
	for (const { value, plugin } of table)
		for (const widget of value) {
			const taken = byPart.get(widget.part);
			if (taken === undefined) byPart.set(widget.part, { widget, plugin });
			else report({ message: `widget "${widget.part}" is contributed twice`, plugins: [taken.plugin, plugin] });
		}
	return [...byPart.values()].map(({ widget }) => widget).sort((a, b) => a.order - b.order);
}
