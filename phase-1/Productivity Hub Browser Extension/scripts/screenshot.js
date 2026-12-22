const CAPTURE_MODES = [
  {
    id: "rectangle",
    title: "Rectangle",
    description: "Drag over the page to capture a rectangular region."
  },
  {
    id: "freehand",
    title: "Freehand shape",
    description: "Draw a closed outline; the area outside it stays transparent."
  },
  {
    id: "circle",
    title: "Circle",
    description: "Click a center point and drag to set the circle’s radius."
  },
  {
    id: "full",
    title: "Visible page",
    description: "Preview the full visible area of the active browser tab."
  }
];

export function renderScreenshot(container) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const copy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Capture a screenshot";
  const description = document.createElement("p");
  description.textContent = "Choose a capture mode, review the preview, and download when ready.";
  copy.append(title, description);
  heading.append(copy);

  const intro = document.createElement("p");
  intro.className = "screenshot-intro";
  intro.textContent = "Region selection works on the active tab’s visible area. Browser-internal pages and local files cannot be captured.";

  const modeGrid = document.createElement("div");
  modeGrid.className = "capture-grid";
  const status = document.createElement("div");
  status.className = "capture-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = "Choose a capture mode to begin.";

  const previewPanel = document.createElement("section");
  previewPanel.className = "screenshot-preview";
  previewPanel.hidden = true;
  const previewHeading = document.createElement("h3");
  previewHeading.textContent = "Preview";
  const previewImage = document.createElement("img");
  previewImage.className = "screenshot-preview-image";
  previewImage.alt = "Screenshot preview";
  const previewActions = document.createElement("div");
  previewActions.className = "screenshot-preview-actions";
  const downloadButton = document.createElement("button");
  downloadButton.className = "primary-button";
  downloadButton.type = "button";
  downloadButton.textContent = "Download PNG";
  const recaptureButton = document.createElement("button");
  recaptureButton.className = "secondary-button";
  recaptureButton.type = "button";
  recaptureButton.textContent = "Recapture";
  previewActions.append(downloadButton, recaptureButton);
  previewPanel.append(previewHeading, previewImage, previewActions);

  let currentPreview = null;
  let activeMode = null;
  let captureInProgress = false;
  const buttons = [];

  function showPreview(preview) {
    if (!preview || typeof preview.dataUrl !== "string"
      || !preview.dataUrl.startsWith("data:image/png;base64,")
      || !CAPTURE_MODES.some((mode) => mode.id === preview.mode)
      || !Number.isInteger(preview.tabId)
      || !Number.isInteger(preview.windowId)) {
      status.textContent = "The screenshot preview could not be displayed because its data was invalid.";
      status.dataset.kind = "error";
      return;
    }
    currentPreview = preview;
    activeMode = preview.mode;
    previewImage.src = preview.dataUrl;
    previewPanel.hidden = false;
    downloadButton.disabled = false;
    status.textContent = "Preview ready. Review the image before downloading.";
    delete status.dataset.kind;
  }

  async function startCapture(mode) {
    if (captureInProgress) {
      return;
    }
    captureInProgress = true;
    for (const button of buttons) {
      button.disabled = true;
    }
    recaptureButton.disabled = true;
    status.textContent = mode === "full"
      ? "Capturing the visible page..."
      : "Preparing the selection overlay...";
    delete status.dataset.kind;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !Number.isInteger(tab.id) || !Number.isInteger(tab.windowId)) {
        throw new Error("No active browser tab is available to capture.");
      }
      const result = await chrome.runtime.sendMessage({
        type: "PRODUCTIVITY_HUB_START_CAPTURE",
        mode,
        tabId: tab.id,
        windowId: tab.windowId
      });
      if (!result?.ok) {
        throw new Error(result?.error || "The screenshot could not be started.");
      }
      activeMode = mode;
      status.textContent = result.message;
      delete status.dataset.kind;
      if (result.preview) {
        showPreview(result.preview);
      }
    } catch (error) {
      const detail = error.message || "Unknown capture error.";
      if (detail.includes("Cannot access contents of the page")) {
        status.textContent = `Chrome denied access to this tab. Open Productivity Hub from its toolbar icon on this tab and retry. Browser-internal pages cannot be captured. Details: ${detail}`;
      } else if (detail.includes("Could not establish connection")) {
        status.textContent = `The extension background worker did not respond. Reload Productivity Hub from chrome://extensions and retry. Details: ${detail}`;
      } else {
        status.textContent = `Capture failed: ${detail}`;
      }
      status.dataset.kind = "error";
    } finally {
      captureInProgress = false;
      for (const button of buttons) {
        button.disabled = false;
      }
      recaptureButton.disabled = !currentPreview;
    }
  }

  for (const mode of CAPTURE_MODES) {
    const button = document.createElement("button");
    button.className = "capture-mode";
    button.type = "button";
    const modeTitle = document.createElement("strong");
    modeTitle.textContent = mode.title;
    const modeDescription = document.createElement("span");
    modeDescription.textContent = mode.description;
    button.append(modeTitle, modeDescription);
    button.addEventListener("click", () => startCapture(mode.id));
    buttons.push(button);
    modeGrid.append(button);
  }

  downloadButton.addEventListener("click", async () => {
    if (!currentPreview || downloadButton.disabled) {
      return;
    }
    downloadButton.disabled = true;
    status.textContent = "Starting PNG download...";
    delete status.dataset.kind;
    try {
      const response = await chrome.runtime.sendMessage({
        type: "PRODUCTIVITY_HUB_DOWNLOAD_CAPTURE",
        dataUrl: currentPreview.dataUrl,
        tabId: currentPreview.tabId,
        windowId: currentPreview.windowId
      });
      if (!response?.ok) {
        throw new Error(response?.error || "The screenshot download could not be started.");
      }
      status.textContent = "Download started.";
    } catch (error) {
      status.textContent = `Download failed: ${error.message}`;
      status.dataset.kind = "error";
    } finally {
      downloadButton.disabled = false;
    }
  });

  recaptureButton.addEventListener("click", () => {
    if (activeMode) {
      startCapture(activeMode);
    }
  });

  function onCapturePreview(message) {
    if (message?.type === "PRODUCTIVITY_HUB_CAPTURE_PREVIEW") {
      showPreview(message.preview);
    }
  }

  chrome.runtime.onMessage.addListener(onCapturePreview);
  container.append(heading, intro, modeGrid, status, previewPanel);

  return () => {
    chrome.runtime.onMessage.removeListener(onCapturePreview);
    previewImage.removeAttribute("src");
    currentPreview = null;
  };
}
