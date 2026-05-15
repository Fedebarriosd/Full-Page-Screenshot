/*
 * background.js
 * 
 * Copyright 2026 federico <fede@garuda-vivobook>
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 * 
 * For further information about the developer, contact me on
 * www.fedebarriosd.com
 * 
 */

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "take-screenshot") {
    await takeFullPageScreenshot();
  }
});

async function takeFullPageScreenshot() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    notify("❌ Screenshot failed", "No active tab found.");
    return;
  }

  const tabId = tab.id;

  try {
    await chrome.debugger.attach({ tabId }, "1.3");

    const { contentSize } = await cdp(tabId, "Page.getLayoutMetrics");
    const width  = Math.ceil(contentSize.width);
    const height = Math.ceil(contentSize.height);

    const { data } = await cdp(tabId, "Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });

    await chrome.debugger.detach({ tabId });

    const ok = await copyImageToClipboard(tabId, data);
    if (!ok) {
      notify("⬇️ Clipboard failed — downloading instead", "");
      downloadImage(data, tab.title);
    }

  } catch (err) {
    notify("❌ Screenshot failed", err.message);
    console.error("[fullpage-screenshot]", err);
    try { await chrome.debugger.detach({ tabId }); } catch {}
  }
}

function cdp(tabId, method, params = {}) {
  return new Promise((resolve, reject) => {
    chrome.debugger.sendCommand({ tabId }, method, params, (result) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(result);
    });
  });
}

async function copyImageToClipboard(tabId, base64png) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      world: "ISOLATED",
      func: async (base64) => {
        try {
          const res  = await fetch(`data:image/png;base64,${base64}`);
          const blob = await res.blob();
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          return { ok: true };
        } catch (e) {
          return { ok: false, error: e.message };
        }
      },
      args: [base64png],
    });

    const result = results?.[0]?.result;
    if (!result?.ok) console.error("[fullpage-screenshot] clipboard error:", result?.error);
    return result?.ok === true;
  } catch (err) {
    console.error("[fullpage-screenshot] scripting error:", err);
    return false;
  }
}

function downloadImage(base64png, title) {
  const filename = (title || "screenshot").replace(/[\\/:*?"<>|]/g, "_").slice(0, 60) + ".png";
  chrome.downloads.download({ url: `data:image/png;base64,${base64png}`, filename, saveAs: false });
}

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icon.png",
    title,
    message,
  });
}
