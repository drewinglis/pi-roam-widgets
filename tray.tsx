// The tray. Pi Roam has no place for one, so it mounts as a part of the session's composer, which knows the session's
// tabs, and draws itself into the element that holds the session's views (`SessionTabs.area`).

import { reportError, type SessionId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useMessages, useMessageText, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { useSessionTabs } from "@earendil-works/pi-roam/v1/web/coding";
import type { ComposerButtonProps } from "@earendil-works/pi-roam/v1/web/transcript";
import {
	Component,
	type ReactNode,
	type RefObject,
	type SyntheticEvent,
	useId,
	useLayoutEffect,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { type Widget, Widgets } from "./contract.web.ts";
import { messages } from "./messages.ts";
import styles from "./tray.module.css";

/** The least width of the session's views, in CSS pixels, that leaves the chat a comfortable one beside the tray. */
const WIDE = 960;

export function TrayPart({ where: { session } }: ComposerButtonProps) {
	const tabs = useSessionTabs();
	if (session === undefined || tabs === undefined || tabs.views.length > 1) return null;
	return <Tray area={tabs.area} session={session} />;
}

function Tray({ area, session }: { readonly area: RefObject<HTMLElement | null>; readonly session: SessionId }) {
	const { t } = useMessages(messages);
	const widgets = useRegistry(Widgets) ?? [];
	const element = useWide(area);
	if (element === undefined || widgets.length === 0) return null;
	return createPortal(
		<aside aria-label={t("tray")} className={styles.tray} onMouseDown={stop}>
			<div className={styles.band} data-widgets-band="" />
			<div className={styles.widgets}>
				{widgets.map((widget) => (
					<Section key={widget.part} session={session} widget={widget} />
				))}
			</div>
		</aside>,
		element,
	);
}

/** Keeps the tray's presses from the composer, its parent in React, which would refuse them the focus. */
function stop(event: SyntheticEvent): void {
	event.stopPropagation();
}

function Section({ widget, session }: { readonly widget: Widget; readonly session: SessionId }) {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const heading = useId();
	const { component: Content, icon: Icon, part, title } = widget;
	return (
		<section aria-labelledby={heading} className={styles.widget} data-widget={part}>
			<h2 className={styles.heading} id={heading}>
				<Icon />
				{text(title)}
			</h2>
			<div className={styles.content}>
				<Boundary broken={<ErrorLine text={t("broken")} />} part={part}>
					<Content session={session} />
				</Boundary>
			</div>
		</section>
	);
}

/** Keeps one widget's error from the others and from the composer. */
class Boundary extends Component<
	{ readonly part: string; readonly broken: ReactNode; readonly children: ReactNode },
	{ readonly failed: boolean }
> {
	override state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	override componentDidCatch(error: unknown): void {
		reportError(`widgets: ${this.props.part} failed`, error);
	}

	override render() {
		return this.state.failed ? this.props.broken : this.props.children;
	}
}

/** `area`'s element while it is at least `WIDE`. */
function useWide(area: RefObject<HTMLElement | null>): HTMLElement | undefined {
	const [wide, setWide] = useState<HTMLElement>();
	useLayoutEffect(() => {
		const element = area.current;
		if (element === null) return;
		// Its whole width: the room the tray takes is padding, which would otherwise make it too narrow for the tray.
		const measure = () => setWide(element.offsetWidth >= WIDE ? element : undefined);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element, { box: "border-box" });
		return () => observer.disconnect();
	}, [area]);
	return wide;
}
