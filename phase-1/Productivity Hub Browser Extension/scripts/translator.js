import {
  loadTranslationLanguages,
  MAX_TRANSLATION_BYTES,
  translateText
} from "./translator-service.js";

function createLanguageSelect(labelText, selectedCode, allowAuto = false) {
  const label = document.createElement("label");
  label.className = "translator-language";
  const labelName = document.createElement("span");
  labelName.textContent = labelText;

  const select = document.createElement("select");
  select.className = "translator-select";
  select.setAttribute("aria-label", labelText);
  if (allowAuto) {
    const option = document.createElement("option");
    option.value = "auto";
    option.textContent = "Detect automatically";
    select.append(option);
  }
  label.append(labelName, select);
  return { label, select };
}

export function renderTranslator(container, { preferences, onPreferencesChange }) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const titleCopy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Translate text";
  const description = document.createElement("p");
  description.textContent = "Translate a paragraph with MyMemory's free translation service.";
  titleCopy.append(title, description);
  heading.append(titleCopy);

  const privacyNotice = document.createElement("p");
  privacyNotice.className = "translator-privacy";
  privacyNotice.textContent = `Text is sent to MyMemory only when you click Translate. Free use is limited to ${MAX_TRANSLATION_BYTES} UTF-8 bytes per request and may be limited to 5,000 characters per day. MyMemory's terms state submitted text segments may be retained long-term; do not submit sensitive text.`;

  const languageRow = document.createElement("div");
  languageRow.className = "translator-languages";
  const source = createLanguageSelect("From", preferences.translatorSource, true);
  const target = createLanguageSelect("To", preferences.translatorTarget);
  const swapButton = document.createElement("button");
  swapButton.className = "secondary-button translator-swap";
  swapButton.type = "button";
  swapButton.textContent = "Swap";
  swapButton.setAttribute("aria-label", "Swap source and target languages");

  const inputLabel = document.createElement("label");
  inputLabel.className = "translator-text-label";
  inputLabel.textContent = "Text to translate";
  const input = document.createElement("textarea");
  input.className = "translator-input";
  input.placeholder = "Enter text to translate...";
  input.setAttribute("aria-label", "Text to translate");
  inputLabel.append(input);

  const byteCount = document.createElement("p");
  byteCount.className = "translator-byte-count";
  byteCount.textContent = `0 / ${MAX_TRANSLATION_BYTES} bytes`;

  const actions = document.createElement("div");
  actions.className = "translator-actions";
  const submitButton = document.createElement("button");
  submitButton.className = "primary-button translator-submit";
  submitButton.type = "button";
  submitButton.textContent = "Translate";
  submitButton.disabled = true;
  const copyButton = document.createElement("button");
  copyButton.className = "secondary-button";
  copyButton.type = "button";
  copyButton.textContent = "Copy translation";
  copyButton.disabled = true;
  const clearButton = document.createElement("button");
  clearButton.className = "secondary-button";
  clearButton.type = "button";
  clearButton.textContent = "Clear";
  actions.append(submitButton, copyButton, clearButton);

  const status = document.createElement("p");
  status.className = "translator-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const resultPanel = document.createElement("section");
  resultPanel.className = "translator-result";
  resultPanel.hidden = true;
  const resultHeading = document.createElement("h3");
  resultHeading.textContent = "Translation";
  const result = document.createElement("p");
  result.className = "translator-result-text";
  resultPanel.append(resultHeading, result);

  let languages = [];
  let languagesReady = false;
  let requestController = null;
  const languageController = new AbortController();

  function populateSelects() {
    source.select.replaceChildren(source.select.options[0]);
    target.select.replaceChildren();
    for (const language of languages) {
      const sourceOption = document.createElement("option");
      sourceOption.value = language.code;
      sourceOption.textContent = language.name;
      source.select.append(sourceOption);

      const targetOption = document.createElement("option");
      targetOption.value = language.code;
      targetOption.textContent = language.name;
      target.select.append(targetOption);
    }

    const sourceExists = preferences.translatorSource === "auto"
      || languages.some((language) => language.code === preferences.translatorSource);
    source.select.value = sourceExists ? preferences.translatorSource : "auto";
    const targetExists = languages.some((language) => language.code === preferences.translatorTarget);
    target.select.value = targetExists
      ? preferences.translatorTarget
      : (languages.some((language) => language.code === "en") ? "en" : languages[0].code);
    languagesReady = true;
    updateInputState();
  }

  function updateInputState() {
    const query = input.value.trim();
    const bytes = new TextEncoder().encode(query).length;
    byteCount.textContent = `${bytes} / ${MAX_TRANSLATION_BYTES} bytes`;
    const hasLineBreak = /[\r\n]/.test(query);
    byteCount.dataset.kind = bytes > MAX_TRANSLATION_BYTES || hasLineBreak ? "error" : "";
    submitButton.disabled = !languagesReady || !query
      || bytes > MAX_TRANSLATION_BYTES || hasLineBreak;
    if (bytes > MAX_TRANSLATION_BYTES) {
      status.textContent = `Text exceeds MyMemory's ${MAX_TRANSLATION_BYTES}-byte per-request limit.`;
      status.dataset.kind = "error";
    } else if (hasLineBreak) {
      status.textContent = "Translate one paragraph at a time.";
      status.dataset.kind = "error";
    } else if (status.dataset.kind === "error") {
      status.textContent = "";
      status.dataset.kind = "";
    }
  }

  function saveLanguages() {
    const result = onPreferencesChange?.({
      translatorSource: source.select.value,
      translatorTarget: target.select.value
    });
    result?.catch?.((error) => {
      status.textContent = `Could not save translation preferences: ${error.message}`;
      status.dataset.kind = "error";
    });
  }

  source.select.addEventListener("change", saveLanguages);
  target.select.addEventListener("change", saveLanguages);
  input.addEventListener("input", updateInputState);
  swapButton.addEventListener("click", () => {
    const previousSource = source.select.value;
    source.select.value = target.select.value;
    target.select.value = previousSource === "auto" ? "en" : previousSource;
    if (!languages.some((language) => language.code === target.select.value)) {
      target.select.value = languages[0]?.code || "";
    }
    saveLanguages();
  });

  submitButton.addEventListener("click", async () => {
    requestController?.abort();
    const controller = new AbortController();
    requestController = controller;
    submitButton.disabled = true;
    copyButton.disabled = true;
    status.dataset.kind = "";
    status.textContent = "Translating...";
    resultPanel.hidden = true;
    try {
      const translation = await translateText(
        input.value,
        source.select.value,
        target.select.value,
        { signal: controller.signal }
      );
      result.textContent = translation.translatedText;
      resultPanel.hidden = false;
      copyButton.disabled = false;
      const detected = source.select.value === "auto"
        ? (languages.find((language) => language.code === translation.detectedLanguage)?.name
          || translation.detectedLanguage)
        : "";
      status.textContent = detected
        ? `Translation complete. Detected source: ${detected}.`
        : "Translation complete.";
    } catch (error) {
      if (error.name !== "AbortError") {
        status.textContent = error.message || "Translation failed.";
        status.dataset.kind = "error";
      }
    } finally {
      if (requestController === controller) {
        requestController = null;
        updateInputState();
      }
    }
  });

  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(result.textContent);
      status.textContent = "Translation copied to clipboard.";
      status.dataset.kind = "";
    } catch (error) {
      status.textContent = `Could not copy to clipboard: ${error.message}`;
      status.dataset.kind = "error";
    }
  });
  clearButton.addEventListener("click", () => {
    requestController?.abort();
    requestController = null;
    input.value = "";
    updateInputState();
    result.textContent = "";
    resultPanel.hidden = true;
    copyButton.disabled = true;
    status.textContent = "";
    status.dataset.kind = "";
    input.focus();
  });

  container.append(
    heading,
    privacyNotice,
    languageRow,
    inputLabel,
    byteCount,
    actions,
    status,
    resultPanel
  );

  loadTranslationLanguages({ signal: languageController.signal })
    .then((availableLanguages) => {
      languages = availableLanguages;
      populateSelects();
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        status.textContent = `Could not load supported languages: ${error.message}`;
        status.dataset.kind = "error";
      }
    });

  return () => {
    languageController.abort();
    requestController?.abort();
  };
}
