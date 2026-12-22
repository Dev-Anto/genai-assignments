const CAPTURE_MODES = new Set(["rectangle", "freehand", "circle", "full"]);
const CAPTURE_TARGET_PREFIX = "productivityHubCaptureTarget:";
const RESTRICTED_PROTOCOLS = new Set([
  "about:",
  "chrome:",
  "chrome-extension:",
  "chrome-search:",
  "chrome-untrusted:",
  "devtools:",
  "edge:",
  "file:",
  "view-source:"
]);

function respondTo(sendResponse, operation) {
  operation.then(
    (result) => sendResponse({ ok: true, ...result }),
    (error) => sendResponse({ ok: false, error: error.message })
  );
}

async function startCapture(mode, tabId, windowId) {
  if (!CAPTURE_MODES.has(mode)) {
    throw new Error("Choose a supported screenshot selection mode.");
  }
  if (!Number.isInteger(tabId) || !Number.isInteger(windowId)) {
    throw new Error("No active browser tab is available to capture.");
  }

  const captureTargetKey = `${CAPTURE_TARGET_PREFIX}${windowId}`;
  const storedTargets = await chrome.storage.session.get(captureTargetKey);
  const captureTarget = storedTargets[captureTargetKey];
  if (captureTarget?.tabId !== tabId) {
    throw new Error("Click the Productivity Hub toolbar icon while the page you want is active, then retry. This grants temporary access to that tab only.");
  }

  const [activeTab] = await chrome.tabs.query({ active: true, windowId });
  if (activeTab?.id !== tabId) {
    throw new Error("The active tab changed. Click the Productivity Hub toolbar icon on the page you want to capture, then retry.");
  }

  let protocol;
  try {
    protocol = new URL(captureTarget.url).protocol;
  } catch {
    protocol = "";
  }
  if (RESTRICTED_PROTOCOLS.has(protocol)) {
    throw new Error("Screenshots are unavailable on browser-internal pages and local files. Open a regular website and try again.");
  }

  const screenshot = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
  const [confirmedTab] = await chrome.tabs.query({ active: true, windowId });
  if (confirmedTab?.id !== tabId) {
    throw new Error("The active tab changed during capture. Click the Productivity Hub toolbar icon on the page you want to capture, then retry.");
  }

  if (mode === "full") {
    return {
      message: "Visible-page preview ready. Review it in Productivity Hub before downloading.",
      preview: { dataUrl: screenshot, mode, tabId, windowId }
    };
  }

  const target = { tabId };
  await chrome.scripting.executeScript({
    target,
    files: ["scripts/capture-overlay.js"]
  });

  await chrome.scripting.executeScript({
    target,
    func: () => {
      const captureApi = globalThis.__PRODUCTIVITY_HUB_CAPTURE_API__;
      if (!captureApi) {
        throw new Error("The screenshot selection tool could not be initialized in this tab.");
      }
      captureApi.cancel();
    }
  });

  const [execution] = await chrome.scripting.executeScript({
    target,
    func: async (captureMode, imageData) => {
      const captureApi = globalThis.__PRODUCTIVITY_HUB_CAPTURE_API__;
      if (!captureApi) {
        throw new Error("The screenshot selection tool could not be initialized in this tab.");
      }
      return captureApi.begin(captureMode, imageData);
    },
    args: [mode, screenshot]
  });
  if (!execution?.result?.message) {
    throw new Error("The screenshot selection tool did not return a capture status.");
  }
  return { message: execution.result.message };
}

async function validateCaptureTarget(tabId, windowId) {
  if (!Number.isInteger(tabId) || !Number.isInteger(windowId)) {
    throw new Error("No authorized browser tab is available for this screenshot.");
  }
  const captureTargetKey = `${CAPTURE_TARGET_PREFIX}${windowId}`;
  const storedTargets = await chrome.storage.session.get(captureTargetKey);
  if (storedTargets[captureTargetKey]?.tabId !== tabId) {
    throw new Error("The capture tab is no longer authorized. Reopen Productivity Hub from the toolbar icon on the page you want.");
  }
  const [activeTab] = await chrome.tabs.query({ active: true, windowId });
  if (activeTab?.id !== tabId) {
    throw new Error("The active tab changed. Reopen Productivity Hub from the toolbar icon on the page you want.");
  }
}

async function forwardCapturePreview(message, sender) {
  if (sender.id !== chrome.runtime.id || !Number.isInteger(sender.tab?.id)) {
    throw new Error("The screenshot preview did not come from an authorized browser tab.");
  }
  if (!CAPTURE_MODES.has(message.mode) || message.mode === "full") {
    throw new Error("The screenshot preview has an unsupported capture mode.");
  }
  if (typeof message.dataUrl !== "string"
    || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(message.dataUrl)) {
    throw new Error("The screenshot preview is not a valid PNG.");
  }
  const tabId = sender.tab.id;
  const windowId = sender.tab.windowId;
  await validateCaptureTarget(tabId, windowId);
  try {
    await chrome.runtime.sendMessage({
      type: "PRODUCTIVITY_HUB_CAPTURE_PREVIEW",
      preview: {
        dataUrl: message.dataUrl,
        mode: message.mode,
        tabId,
        windowId
      }
    });
  } catch (error) {
    throw new Error(`The preview could not be delivered to the Side Panel. Reopen Productivity Hub and retry. ${error.message}`);
  }
  return { message: "Screenshot preview sent to Productivity Hub." };
}

async function downloadCapture(message, sender) {
  if (sender.id !== chrome.runtime.id
    || typeof sender.url !== "string"
    || !sender.url.startsWith(chrome.runtime.getURL("popup.html"))) {
    throw new Error("Download the screenshot from the Productivity Hub preview.");
  }
  if (typeof message.dataUrl !== "string"
    || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(message.dataUrl)) {
    throw new Error("The screenshot image is not a valid PNG.");
  }
  await validateCaptureTarget(message.tabId, message.windowId);

  const timestamp = new Date().toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  const downloadId = await chrome.downloads.download({
    url: message.dataUrl,
    filename: `Productivity-Hub-${timestamp}.png`,
    conflictAction: "uniquify",
    saveAs: false
  });
  return { message: "The PNG download has started.", downloadId };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "PRODUCTIVITY_HUB_START_CAPTURE") {
    respondTo(sendResponse, startCapture(message.mode, message.tabId, message.windowId));
    return true;
  }

  if (message?.type === "PRODUCTIVITY_HUB_DOWNLOAD_CAPTURE") {
    respondTo(sendResponse, downloadCapture(message, sender));
    return true;
  }

  if (message?.type === "PRODUCTIVITY_HUB_CAPTURE_READY") {
    respondTo(sendResponse, forwardCapturePreview(message, sender));
    return true;
  }

  return false;
});

function configureSidePanel() {
  if (!chrome.sidePanel?.setPanelBehavior) {
    return;
  }
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }, () => {
    if (chrome.runtime.lastError) {
      console.error("Could not configure the Productivity Hub side panel.", chrome.runtime.lastError.message);
    }
  });
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!Number.isInteger(tab.id) || !Number.isInteger(tab.windowId) || !chrome.sidePanel?.open) {
    console.error("The Productivity Hub side panel cannot be opened in this browser window.");
    return;
  }
  const captureTargetKey = `${CAPTURE_TARGET_PREFIX}${tab.windowId}`;
  try {
    const targetSaved = chrome.storage.session.set({
      [captureTargetKey]: {
        tabId: tab.id,
        url: tab.url || ""
      }
    });
    const panelOpened = chrome.sidePanel.open({ windowId: tab.windowId });
    await Promise.all([targetSaved, panelOpened]);
  } catch (error) {
    console.error("Could not prepare the Productivity Hub side panel.", error.message);
  }
});

configureSidePanel();
chrome.runtime.onInstalled.addListener(configureSidePanel);
