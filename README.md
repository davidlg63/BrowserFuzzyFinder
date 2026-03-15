# Fuzzy Search

A browser extension for fuzzy searching your bookmarks, open tabs, and browsing history. Trigger the search overlay with a keyboard shortcut and quickly jump to what you need.

**Default shortcut:** `Ctrl+Shift+K` (`Cmd+Shift+K` on macOS)

## Prerequisites

- [Node.js](https://nodejs.org/) (v16 or later)

## Building

```bash
# Install dependencies
npm install

# Build for both Chrome and Firefox
npm run build
```

This produces two ready-to-load bundles:

- `dist/chrome/` — Chrome (Manifest V3, service worker)
- `dist/firefox/` — Firefox (Manifest V3, background scripts)

> **Tip:** During development, use `npm run watch` to automatically rebuild on file changes.

## Installation

### Chrome

1. Open **chrome://extensions** in Chrome.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the `dist/chrome` folder.
5. The **Fuzzy Search** extension icon will appear in the toolbar.

### Firefox

1. Open **about:debugging#/runtime/this-firefox** in Firefox.
2. Click **Load Temporary Add-on…**
3. Navigate to the `dist/firefox` folder and select **manifest.json**.
4. The **Fuzzy Search** extension icon will appear in the toolbar.

> **Note:** Temporary add-ons in Firefox are removed when the browser is closed. For permanent installation, the extension must be signed and installed as an `.xpi` file.

## Usage

Press `Ctrl+Shift+K` (`Cmd+Shift+K` on macOS) on any page to open the search overlay. Start typing to fuzzy-search across your bookmarks, open tabs, and history, then select a result to navigate to it.

## Running Tests

```bash
npm test
```
