// The plugin's web contract: how another plugin adds a widget to the tray. Without this plugin, what they add waits
// unread.

import type { MessageData, SessionId } from "@earendil-works/pi-roam/v1";
import type { ComponentType } from "react";
import { widgetsPlugin } from "./plugin.ts";

export type WidgetProps = { readonly session: SessionId };

export type Widget = {
	/** Its name, `<plugin>.<name>`: the first in plugin order wins a name, a second is reported. */
	readonly part: string;
	/** The heading of its card. */
	readonly title: MessageData;
	readonly icon: ComponentType;
	/** Its place among the widgets, the lowest on top; ties in plugin order. */
	readonly order: number;
	/** The card's content. While it draws no element, the card doesn't show. It mounts only while the tray shows. */
	readonly component: ComponentType<WidgetProps>;
};

/** Every plugin's widgets, by `order`. */
export const Widgets = widgetsPlugin.registry<readonly Widget[], readonly Widget[]>("widgets", { version: 1 });
