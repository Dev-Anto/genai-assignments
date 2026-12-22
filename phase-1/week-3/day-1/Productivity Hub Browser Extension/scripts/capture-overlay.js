(() => {
  if (globalThis.__productivityHubCaptureInstalled) {
    return;
  }

  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  let activeCapture = null;
  let activeCaptureCleanup = null;

  function makeSvgElement(name, attributes = {}) {
    const element = document.createElementNS(SVG_NAMESPACE, name);
    for (const [key, value] of Object.entries(attributes)) {
      element.setAttribute(key, value);
    }
    return element;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function pathForSelection(selection) {
    if (!selection) {
      return "";
    }

    if (selection.mode === "rectangle") {
      const { start, end } = selection;
      const left = Math.min(start.x, end.x);
      const right = Math.max(start.x, end.x);
      const top = Math.min(start.y, end.y);
      const bottom = Math.max(start.y, end.y);
      return `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;
    }

    if (selection.mode === "circle") {
      const { center, radius } = selection;
      return [
        `M ${center.x - radius} ${center.y}`,
        `A ${radius} ${radius} 0 1 0 ${center.x + radius} ${center.y}`,
        `A ${radius} ${radius} 0 1 0 ${center.x - radius} ${center.y}`,
        "Z"
      ].join(" ");
    }

    if (selection.points.length === 0) {
      return "";
    }
    const [first, ...remaining] = selection.points;
    return `M ${first.x} ${first.y} ${remaining.map((point) => `L ${point.x} ${point.y}`).join(" ")} Z`;
  }

  function selectionBounds(selection, viewportWidth, viewportHeight) {
    let left;
    let top;
    let right;
    let bottom;

    if (selection.mode === "rectangle") {
      left = Math.min(selection.start.x, selection.end.x);
      top = Math.min(selection.start.y, selection.end.y);
      right = Math.max(selection.start.x, selection.end.x);
      bottom = Math.max(selection.start.y, selection.end.y);
    } else if (selection.mode === "circle") {
      left = selection.center.x - selection.radius;
      top = selection.center.y - selection.radius;
      right = selection.center.x + selection.radius;
      bottom = selection.center.y + selection.radius;
    } else {
      const xs = selection.points.map((point) => point.x);
      const ys = selection.points.map((point) => point.y);
      left = Math.min(...xs);
      top = Math.min(...ys);
      right = Math.max(...xs);
      bottom = Math.max(...ys);
    }

    left = clamp(left, 0, viewportWidth);
    top = clamp(top, 0, viewportHeight);
    right = clamp(right, 0, viewportWidth);
    bottom = clamp(bottom, 0, viewportHeight);
    return { left, top, width: right - left, height: bottom - top };
  }

  function polygonArea(points) {
    let area = 0;
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      area += current.x * next.y - next.x * current.y;
    }
    return Math.abs(area) / 2;
  }

  function isUsableSelection(selection, bounds) {
    if (bounds.width < 5 || bounds.height < 5) {
      return false;
    }
    return selection.mode !== "freehand"
      || (selection.points.length >= 3 && polygonArea(selection.points) >= 20);
  }

  function drawSelection(capture) {
    const path = pathForSelection(capture.selection);
    capture.maskPath.setAttribute("d", path);
    capture.outlinePath.setAttribute("d", path);
  }

  function createSelectionOverlay(mode, screenshot) {
    if (activeCapture) {
      removeOverlay(activeCapture);
    }

    const host = document.createElement("div");
    host.setAttribute("aria-label", "Screenshot selection");
    host.style.setProperty("position", "fixed", "important");
    host.style.setProperty("inset", "0", "important");
    host.style.setProperty("z-index", "2147483647", "important");
    host.style.setProperty("pointer-events", "auto", "important");
    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; display: block; position: fixed; inset: 0; }
      .selection-layer { position: fixed; inset: 0; width: 100%; height: 100%; cursor: crosshair; pointer-events: auto; touch-action: none; }
      .toolbar { position: fixed; z-index: 1; top: 16px; left: 50%; display: flex; align-items: center; gap: 14px; max-width: calc(100vw - 24px); padding: 10px 12px; transform: translateX(-50%); border: 1px solid #dfe2ec; border-radius: 10px; background: #fff; box-shadow: 0 8px 26px rgb(20 24 40 / 22%); color: #20243a; font: 13px/1.35 "Segoe UI", Arial, sans-serif; pointer-events: auto; }
      .instruction { max-width: 460px; }
      .cancel { flex: 0 0 auto; padding: 6px 10px; border: 1px solid #dfe2ec; border-radius: 7px; background: #fff; color: #34384b; cursor: pointer; font: inherit; }
      .cancel:hover { border-color: #6258d9; color: #5147c6; }
      .mask { fill: #000; }
      .shade { fill: rgb(12 15 27 / 42%); }
      .outline { fill: rgb(98 88 217 / 13%); stroke: #7269f1; stroke-width: 2; vector-effect: non-scaling-stroke; }
      .toolbar-status { position: fixed; z-index: 1; bottom: 18px; left: 50%; max-width: calc(100vw - 24px); padding: 8px 12px; transform: translateX(-50%); border-radius: 8px; background: #20243a; color: #fff; font: 12px/1.4 "Segoe UI", Arial, sans-serif; pointer-events: none; }
    `;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const svg = makeSvgElement("svg", {
      class: "selection-layer",
      viewBox: `0 0 ${viewportWidth} ${viewportHeight}`,
      preserveAspectRatio: "none",
      "aria-hidden": "true"
    });
    const defs = makeSvgElement("defs");
    const mask = makeSvgElement("mask", {
      id: "capture-selection-mask",
      x: "0",
      y: "0",
      width: String(viewportWidth),
      height: String(viewportHeight),
      maskUnits: "userSpaceOnUse"
    });
    mask.append(makeSvgElement("rect", {
      x: "0",
      y: "0",
      width: String(viewportWidth),
      height: String(viewportHeight),
      fill: "#fff"
    }));
    const maskPath = makeSvgElement("path", { class: "mask" });
    mask.append(maskPath);
    defs.append(mask);
    const shade = makeSvgElement("rect", {
      class: "shade",
      x: "0",
      y: "0",
      width: String(viewportWidth),
      height: String(viewportHeight),
      mask: "url(#capture-selection-mask)"
    });
    const outlinePath = makeSvgElement("path", { class: "outline" });
    svg.append(defs, shade, outlinePath);

    const toolbar = document.createElement("div");
    toolbar.className = "toolbar";
    toolbar.setAttribute("role", "dialog");
    toolbar.setAttribute("aria-modal", "true");
    const instruction = document.createElement("span");
    instruction.className = "instruction";
    instruction.textContent = mode === "rectangle"
      ? "Drag to select a rectangle. Press Esc to cancel."
      : mode === "circle"
        ? "Click the circle’s center and drag to set its radius. Press Esc to cancel."
        : "Draw a closed shape with your pointer. Press Esc to cancel.";
    const cancelButton = document.createElement("button");
    cancelButton.className = "cancel";
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    toolbar.append(instruction, cancelButton);

    const status = document.createElement("div");
    status.className = "toolbar-status";
    status.setAttribute("role", "status");
    status.textContent = "Select an area on the page.";
    shadow.append(style, svg, toolbar, status);
    document.documentElement.append(host);

    const capture = {
      host,
      screenshot,
      mode,
      viewportWidth,
      viewportHeight,
      svg,
      maskPath,
      outlinePath,
      status,
      selection: null,
      pointerId: null
    };
    activeCapture = host;

    function pointFromEvent(event) {
      return {
        x: clamp(event.clientX, 0, viewportWidth),
        y: clamp(event.clientY, 0, viewportHeight)
      };
    }

    function clearSelection() {
      capture.selection = null;
      drawSelection(capture);
    }

    function onPointerDown(event) {
      if (event.button !== 0 || event.target === cancelButton) {
        return;
      }
      event.preventDefault();
      capture.pointerId = event.pointerId;
      svg.setPointerCapture(event.pointerId);
      const point = pointFromEvent(event);
      capture.selection = mode === "freehand"
        ? { mode, points: [point] }
        : mode === "circle"
          ? { mode, center: point, radius: 0 }
          : { mode, start: point, end: point };
      status.textContent = "Release to capture the selection.";
      drawSelection(capture);
    }

    function onPointerMove(event) {
      if (capture.pointerId !== event.pointerId || !capture.selection) {
        return;
      }
      event.preventDefault();
      const point = pointFromEvent(event);
      if (mode === "freehand") {
        const previous = capture.selection.points.at(-1);
        if (Math.hypot(point.x - previous.x, point.y - previous.y) >= 2) {
          capture.selection.points.push(point);
        }
      } else if (mode === "circle") {
        capture.selection.radius = Math.hypot(
          point.x - capture.selection.center.x,
          point.y - capture.selection.center.y
        );
      } else {
        capture.selection.end = point;
      }
      drawSelection(capture);
    }

    async function onPointerUp(event) {
      if (capture.pointerId !== event.pointerId || !capture.selection) {
        return;
      }
      event.preventDefault();
      capture.pointerId = null;
      const point = pointFromEvent(event);
      if (mode === "freehand") {
        const previous = capture.selection.points.at(-1);
        if (Math.hypot(point.x - previous.x, point.y - previous.y) >= 2) {
          capture.selection.points.push(point);
        }
      } else if (mode === "circle") {
        capture.selection.radius = Math.hypot(
          point.x - capture.selection.center.x,
          point.y - capture.selection.center.y
        );
      } else {
        capture.selection.end = point;
      }
      drawSelection(capture);
      const bounds = selectionBounds(capture.selection, viewportWidth, viewportHeight);
      if (!isUsableSelection(capture.selection, bounds)) {
        status.textContent = "That selection is too small. Try drawing a larger area.";
        clearSelection();
        return;
      }

      svg.style.pointerEvents = "none";
      status.textContent = "Preparing your PNG preview...";
      try {
        const imageData = await cropScreenshot(capture, bounds);
        const result = await requestPreview(imageData, mode);
        if (!result?.ok) {
          throw new Error(result?.error || "The screenshot preview could not be sent.");
        }
        status.textContent = "Preview ready in Productivity Hub. You can close this selection.";
        window.setTimeout(() => removeOverlay(host), 900);
      } catch (error) {
        status.textContent = `Capture failed: ${error.message}`;
        svg.style.pointerEvents = "auto";
      }
    }

    function onPointerCancel(event) {
      if (capture.pointerId !== event.pointerId) {
        return;
      }
      capture.pointerId = null;
      clearSelection();
      status.textContent = "Selection canceled. Try again or press Esc to close.";
    }

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        removeOverlay(host);
      }
    }

    svg.addEventListener("pointerdown", onPointerDown);
    svg.addEventListener("pointermove", onPointerMove);
    svg.addEventListener("pointerup", onPointerUp);
    svg.addEventListener("pointercancel", onPointerCancel);
    cancelButton.addEventListener("click", () => removeOverlay(host));
    cancelButton.addEventListener("pointerdown", (event) => event.stopPropagation());
    window.addEventListener("keydown", onKeyDown, true);

    capture.cleanup = () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
    activeCaptureCleanup = capture.cleanup;
  }

  function removeOverlay(host) {
    if (activeCapture !== host) {
      return;
    }
    if (activeCaptureCleanup) {
      activeCaptureCleanup();
    }
    host.remove();
    activeCapture = null;
    activeCaptureCleanup = null;
  }

  function loadScreenshot(dataUrl) {
    const prefix = "data:image/png;base64,";
    if (!dataUrl.startsWith(prefix)) {
      return Promise.reject(new Error("The captured image is not a PNG."));
    }

    const binary = atob(dataUrl.slice(prefix.length));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return createImageBitmap(new Blob([bytes], { type: "image/png" }));
  }

  async function cropScreenshot(capture, bounds) {
    const image = await loadScreenshot(capture.screenshot);
    try {
      const scaleX = image.width / capture.viewportWidth;
      const scaleY = image.height / capture.viewportHeight;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(bounds.width * scaleX));
      canvas.height = Math.max(1, Math.ceil(bounds.height * scaleY));

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Image processing is unavailable in this tab.");
      }
      context.scale(scaleX, scaleY);
      context.translate(-bounds.left, -bounds.top);
      context.beginPath();
      if (capture.mode === "rectangle") {
        context.rect(
          capture.selection.start.x,
          capture.selection.start.y,
          capture.selection.end.x - capture.selection.start.x,
          capture.selection.end.y - capture.selection.start.y
        );
      } else if (capture.mode === "circle") {
        context.arc(
          capture.selection.center.x,
          capture.selection.center.y,
          capture.selection.radius,
          0,
          Math.PI * 2
        );
      } else {
        const [first, ...remaining] = capture.selection.points;
        context.moveTo(first.x, first.y);
        for (const point of remaining) {
          context.lineTo(point.x, point.y);
        }
        context.closePath();
      }
      context.clip();
      context.drawImage(image, 0, 0, capture.viewportWidth, capture.viewportHeight);
      return canvas.toDataURL("image/png");
    } finally {
      image.close();
    }
  }

  function requestPreview(dataUrl, mode) {
    return chrome.runtime.sendMessage({
      type: "PRODUCTIVITY_HUB_CAPTURE_READY",
      dataUrl,
      mode
    });
  }

  async function beginCapture(mode, screenshot) {
    if (mode === "full") {
      if (activeCapture) {
        removeOverlay(activeCapture);
      }
      return { message: "Visible-page preview ready. Review it in Productivity Hub before downloading." };
    }
    if (mode !== "rectangle" && mode !== "freehand" && mode !== "circle") {
      throw new Error("That screenshot selection mode is not supported.");
    }
    createSelectionOverlay(mode, screenshot);
    return { message: "Selection overlay ready. Click the page and draw your capture area." };
  }

  function cancelCapture() {
    if (activeCapture) {
      removeOverlay(activeCapture);
    }
  }

  globalThis.__PRODUCTIVITY_HUB_CAPTURE_API__ = {
    begin: beginCapture,
    cancel: cancelCapture
  };
  globalThis.__productivityHubCaptureInstalled = true;
})();
