# Widget tray

A Pi Roam plugin (`drewinglis.widgets`) that shows a tray of small widgets beside a session's chat. It has no widgets of
its own: other plugins add them, such as the pull requests of
[pi-roam-pr-events](https://github.com/drewinglis/pi-roam-pr-events).

## When it shows

- While the chat is the only view open. Files, Terminals or any other view takes its place, and it comes back once they
  are closed.
- While at least one widget has something to show.
- Where the session's views are at least 960 pixels wide, so never on a phone. The chat makes room: the tray never covers
  it.

## Add a widget

Depend on this repository at a commit, which needs no npm package. A `git+https` or `github:` address also works to
install, but npm writes it to the lockfile as SSH.

```json
"dependencies": {
  "pi-roam-widgets": "https://codeload.github.com/drewinglis/pi-roam-widgets/tar.gz/<commit>"
}
```

Then contribute it from your `web.tsx`:

```tsx
import { Widgets } from "pi-roam-widgets/contract.web";

self.contribute(Widgets, [
	{ part: "acme.deploys.latest", title: messages.message("title"), icon: CloudIcon, order: 50, component: Latest },
]);

function Latest({ session }: WidgetProps) {
	// …
}
```

- The tray draws the card and its heading, and your component what is in it. While it draws no element, the card doesn't
  show.
- `order` sorts the cards, the lowest on top.
- The component mounts only while the tray shows, so keep nothing in it that must last.
- An error in it stays in its card.

Don't name `drewinglis.widgets` in your `plugin.json`'s `requires`: without the tray, your widget isn't drawn, and the rest
of your plugin works. Where it was never installed, Pi Roam notes once per page load that nothing serves
`drewinglis.widgets.widgets`, which is harmless.

## Limits

- **Only people who may write in a session see it**: it hangs on the composer, as Pi Roam has no place for a tray.
- **A Pi Roam update can break its layout**, for the same reason. The browser tests check it.

## Install

```sh
pi-roam plugin install git:github.com/drewinglis/pi-roam-widgets
```

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:browser
```

`npm run test:browser` needs Chrome or Chromium, named by `CHROMIUM_BIN` if it isn't on the `PATH`. With `PI_ROAM_SHOTS` set
to a folder, it leaves screenshots there.

On NixOS, npm's Biome binary doesn't run: set `BIOME_BINARY` to one from nixpkgs or Biome's static `musl` build.

## License

[MIT](LICENSE)
