import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { composeWidgets } from "./compose.ts";
import { Widgets } from "./contract.web.ts";
import { messages } from "./messages.ts";
import { widgetsPlugin } from "./plugin.ts";
import { TrayPart } from "./tray.tsx";

export default defineFacet((host, self) => {
	self.contribute(Translations, messages.translations);
	host.serve(Widgets, { compose: composeWidgets });
	composerPart(self, { slot: "below", part: widgetsPlugin.id("tray"), component: TrayPart });
});
