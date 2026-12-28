// The tray in a real browser, in a session of a real server: jsdom has no layout, and the layout is what can break.
import assert from "node:assert/strict";
import { cp, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, before, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, type SessionId, sessionOf } from "@earendil-works/pi-roam/v1";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	BROWSER_SKIP,
	DESKTOP,
	ids,
	type OpenedPage,
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
} from "@earendil-works/pi-roam/v1/testing";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const TRAY = `document.querySelector('aside[aria-label="Widgets"]')`;
const FIRST = `document.querySelector('[data-widget="drewinglis.two-widgets.first"]')`;
const WIDE = { ...DESKTOP, width: 1440 };

let folder: string;
let page: OpenedPage;
let session: SessionId;

before(async () => {
	folder = await mkdtemp(join(tmpdir(), "pi-roam-widgets-"));
	const plugin = join(folder, "widgets");
	const two = join(folder, "two");
	for (const file of await readdir(ROOT))
		if (file === "plugin.json" || /\.(tsx?|css)$/.test(file)) await cp(join(ROOT, file), join(plugin, file));
	await cp(join(ROOT, "test/two-widgets"), two, { recursive: true });
	// The contract as npm would install it.
	await writeFile(join(two, "package.json"), JSON.stringify({ dependencies: { "pi-roam-widgets": "*" } }));
	for (const file of ["package.json", "contract.web.ts", "plugin.ts"])
		await cp(join(ROOT, file), join(two, "node_modules/pi-roam-widgets", file));
});
after(() => rm(folder, { recursive: true, force: true }));

beforeEach(async () => {
	if (BROWSER_SKIP !== false) return;
	page = await openPage(
		{ plugins: [join(folder, "widgets"), join(folder, "two"), TEST_MODEL_PROVIDER], as: owner, viewport: WIDE },
		context,
	);
	const by = await owner(page.server, context);
	session = await page.server.host.root(async (ctx) => {
		const things = await ctx.get(Things, {});
		const pi = await things.pi({}, ctx);
		const provider = await testModelProvider(page.server, { workspace: pi, by, script: ["Hello."] }, ctx);
		const input = { model: { provider, model: ids.model("faux-1"), thinking: "off" } } as const;
		const maker = { kind: "person", person: by.person } as const;
		return sessionOf(
			(await makeWorkspace(things, SessionWorkspace, { workspace: pi, name: "S", input, by: maker }, ctx)).workspace,
		);
	}, context);
	await page.open(`/at/w/${session}`);
	await page.browser.wait(`document.querySelector("[data-composer-field]") !== null`);
});
afterEach(() => page?.close(context));

/** Whether an element shows, with a box. */
const shows = (element: string) => `(${element}?.checkVisibility({ visibilityProperty: true }) ?? false)`;
const box = (element: string) =>
	page.browser.evaluate<{ left: number; right: number; top: number; bottom: number }>(
		`(({ left, right, top, bottom }) => ({ left, right, top, bottom }))(${element}.getBoundingClientRect())`,
	);
const draw = (what: string) =>
	page.browser.evaluate(`window.dispatchEvent(new CustomEvent("test-widgets", { detail: "${what}" }))`);
const shot = async (name: string) => {
	const { PI_ROAM_SHOTS } = process.env;
	if (PI_ROAM_SHOTS !== undefined) await page.browser.screenshot(join(PI_ROAM_SHOTS, `${name}.png`));
};

const skip = BROWSER_SKIP;

it("shows the widgets that draw something, in order, beside the chat and never over it", { skip }, async () => {
	await page.browser.wait(shows(FIRST));
	await shot("wide");
	assert.deepEqual(
		await page.browser.evaluate(
			`[...document.querySelectorAll("[data-widget]")].filter((card) => card.checkVisibility()).map((card) => card.innerText)`,
		),
		["First\n\nOne line of a widget", "Second\nPress"],
	);
	assert.equal(await page.browser.evaluate(`document.querySelector("[data-first]").dataset.first`), session);
	const field = await box(`document.querySelector("[data-composer-field]")`);
	const tray = await box(TRAY);
	assert.ok(field.right <= tray.left, `the composer ends at ${field.right}, the tray starts at ${tray.left}`);
	assert.deepEqual([tray.top, tray.right, tray.bottom], [0, WIDE.width, WIDE.height], "a panel to the window's edges");
	const tabs = await box(`document.querySelector("[data-pane-tabs]")`);
	const band = await box(`document.querySelector("[data-widgets-band]")`);
	assert.equal(band.bottom, tabs.bottom, "the line below the tabs goes on over the tray");
	assert.equal(tabs.right, tray.left);

	await draw("none");
	await page.browser.wait(`!${shows(FIRST)}`);
	const alone = await box(`document.querySelector("[data-composer-field]")`);
	assert.ok(alone.right > field.right, "the chat has the tray's room back");
	assert.deepEqual(page.browser.errors, []);
});

it("gives way to another view, and comes back once it is closed", { skip }, async () => {
	await page.browser.wait(shows(FIRST));
	await page.browser.click("[data-coding-add]");
	await page.browser.click("[data-coding-add-item]");
	await page.browser.wait(`${TRAY} === null`);
	await shot("pane");
	await page.browser.click("[data-pane-close]");
	await page.browser.wait(shows(FIRST));
	assert.deepEqual(page.browser.errors, []);
});

it("hides where the chat would get too narrow", { skip }, async () => {
	await page.browser.wait(shows(FIRST));
	await page.browser.size({ ...DESKTOP, width: 1024 });
	await page.browser.wait(`${TRAY} === null`);
	await shot("narrow");
	await page.browser.size(PHONE);
	await page.browser.wait(`${TRAY} === null && document.querySelector("[data-composer-field]") !== null`);
	await shot("phone");
	await page.browser.size(WIDE);
	await page.browser.wait(shows(FIRST));
});

it("keeps a widget's error to its own section", { skip }, async () => {
	await page.browser.wait(shows(FIRST));
	await draw("bad");
	await page.browser.wait(`document.body.innerText.includes("This widget stopped working.")`);
	assert.ok(
		await page.browser.evaluate(`${shows(FIRST)} && document.querySelector("[data-composer-field]") !== null`),
	);
	assert.ok(page.browser.errors.some((error) => error.includes("bad widget")));
});
