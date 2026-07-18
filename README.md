# Chat CSS — OBS Chat Overlay Generator

A browser-based tool that generates custom CSS for OBS live chat overlays. Pick a preset or tweak everything by hand, preview it live, then copy or download the CSS and drop it into OBS. No build step, no server, no data leaves your browser.

**[Live demo](https://itsrickyboi.github.io/CSSGeneratorOBS/)**

## Features

- **20+ free Google Fonts**, grouped by vibe (Sans, Kawaii/Rounded, Futuristic, Retro/Pixel, Elegant/Serif, Handwritten/Fun)
- **Typography, message box, and motion controls** — colors, sizing, padding, border radius, drop shadow, username glow
- **entrance animations** — fade, slide up, slide from right, pop, bounce
- **Profile picture styling** — shape, size, border, glow
- **Mod message styling** — name color, badge color, bold toggle
- **Superchat / donation styling** — background, text and amount colors, size boost, glow highlight
- **Decoration stickers** — pin an emoji or image URL to a corner of every message, pure CSS (`::after`), no extra HTML required
- **Live monitor preview** with a "simulate new message" button
- **Collapsible control sections** so the panel stays compact
- Copy to clipboard or download as a `.css` file

## Getting started

This is a static site — three files, no dependencies, no build step.

```
git clone <your-repo-url>
cd <repo>
```

Open `index.html` directly in a browser, or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Using the generated CSS in OBS

1. Add a **Browser Source** to your OBS scene.
2. Set its width/height to match your chat area (e.g. 400×600).
3. Point the URL at your chat widget's page (a Twitch/YouTube chat embed, or your own HTML).
4. Paste the generated CSS into the Browser Source's **Custom CSS** field.
5. Turn off "Shutdown source when not visible" and turn on "Refresh browser when scene becomes active" for reliability.

The generated CSS targets these class names — your chat widget's HTML needs to use them (or you adjust the selectors after copying):

| Class | Purpose |
|---|---|
| `.chat-container` | wraps all messages |
| `.chat-message` | one chat message |
| `.chat-username` | the sender's name |
| `.chat-text` | the message body |
| `.chat-avatar` | profile picture element |
| `.chat-message--mod` | add to a message to apply mod styling |
| `.mod-badge` | mod badge element inside a message |
| `.chat-message--superchat` | add to a message to apply superchat/donation styling |
| `.superchat-amount` | the donation amount element |

The decoration sticker needs no extra class — it's a `::after` pseudo-element on `.chat-message`.

## Project structure

```
index.html    control panel + preview + export UI
style.css     tool's own UI styling (not the generated output)
presets.js    PRESETS array + DEFAULT_VALUES + CATEGORY_LABELS
script.js     state management, CSS generation, preview rendering
```

Everything is driven by a single `state` object in `script.js`. Every control writes to `state`, then `render()` regenerates the live preview and the CSS output from it.

## Adding a new preset

Open `presets.js` and copy an existing preset object inside `PRESETS`:

```js
{
  id: "my-preset",          // unique, used internally
  name: "My Preset",        // shown on the card
  category: "kawaii",       // any string — new categories get their own tab automatically
  blurb: "One line describing the vibe.",
  values: {
    // any subset of DEFAULT_VALUES — omitted fields fall back to defaults
    fontFamily: "'Fredoka', sans-serif",
    textColor: "#ffffff",
    // ...
  },
},
```

To add a brand-new category, just use a new `category` string and add a matching entry to `CATEGORY_LABELS` at the top of `presets.js` (optional — it'll fall back to the raw string if you skip it).

## Adding a new font

1. Add the family to the Google Fonts `<link>` in `index.html` (`<head>`).
2. Add an `<option>` for it in the `#fontFamily` select, inside whichever `<optgroup>` fits.

## License

MIT
