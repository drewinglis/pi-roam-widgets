// A plugin that adds widgets, as another repository's would. The page's `test-widgets` event switches what they draw.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { InfoIcon, plugin } from "@earendil-works/pi-roam/v1/web";
import { type WidgetProps, Widgets } from "pi-roam-widgets/contract.web";
import { useEffect, useState } from "react";

const messages = plugin("drewinglis.two-widgets").messages({ en: { first: "First", second: "Second", bad: "Bad" } });

type Shows = "all" | "none" | "bad";

function useShows(): Shows {
	const [shows, setShows] = useState<Shows>("all");
	useEffect(() => {
		const change = (event: Event) => setShows((event as CustomEvent<Shows>).detail);
		window.addEventListener("test-widgets", change);
		return () => window.removeEventListener("test-widgets", change);
	}, []);
	return shows;
}

function First({ session }: WidgetProps) {
	return useShows() === "none" ? null : <p data-first={session}>One line of a widget</p>;
}

function Second() {
	return useShows() === "none" ? null : <button type="button">Press</button>;
}

function Bad(): null {
	if (useShows() === "bad") throw new Error("bad widget");
	return null;
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	const add = { icon: InfoIcon };
	self.contribute(Widgets, [
		{
			...add,
			part: "drewinglis.two-widgets.second",
			title: messages.message("second"),
			order: 20,
			component: Second,
		},
		{ ...add, part: "drewinglis.two-widgets.first", title: messages.message("first"), order: 10, component: First },
		{ ...add, part: "drewinglis.two-widgets.bad", title: messages.message("bad"), order: 30, component: Bad },
	]);
});
