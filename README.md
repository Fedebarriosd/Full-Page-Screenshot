# Full Page Screenshot

A minimal Brave/Chromium extension that captures the full height of any web page
and copies it directly to the clipboard — no cropping, no save dialog, no noise.

Press **Ctrl+Shift+S** (or reassign in `brave://extensions/shortcuts`).

## How it works

The extension uses the Chrome DevTools Protocol (`chrome.debugger`) to call
`Page.captureScreenshot` with `captureBeyondViewport: true`, which renders content
outside the visible viewport without touching the live layout. The resulting PNG is
written to the clipboard via `chrome.scripting.executeScript` injected into the
active (focused) tab, using the `clipboardWrite` manifest permission to bypass
per-site permission prompts.

If the clipboard write fails for any reason, the image is downloaded automatically
as a fallback. Error notifications appear only when something goes wrong.

## Installation

This extension is not published to any store. Load it unpacked:

1. Clone or download this repository
2. Open `brave://extensions` (or `chrome://extensions`)
3. Enable **Developer mode**
4. Click **Load unpacked** and select this folder
5. Go to `brave://extensions/shortcuts` and assign the shortcut if needed

## Permissions

| Permission | Why |
|---|---|
| `debugger` | Access to Chrome DevTools Protocol for full-page capture |
| `activeTab` | Identify the current tab |
| `scripting` | Inject clipboard write into the focused tab |
| `clipboardWrite` | Write images to clipboard without per-site prompts |
| `notifications` | Show error alerts if something fails |
| `downloads` | Fallback download if clipboard write fails |

## Philosophy

Free as in freedom, not free pizza. Forever.
