import { loadTranslationLanguages } from "./translator-service.js";
import { UNIT_PRECISIONS } from "./units-data.js";

function createSelect(className, ariaLabel) {
  const select = document.createElement("select");
  select.className = className;
  select.setAttribute("aria-label", ariaLabel);
  return select;
}

function appendSetting(container, titleText, descriptionText, control) {
  const row = document.createElement("label");
  row.className = "settings-row";
  const copy = document.createElement("span");
  const title = document.createElement("strong");
  title.textContent = titleText;
  const description = document.createElement("span");
  description.textContent = descriptionText;
  copy.append(title, description);
  row.append(copy, control);
  container.append(row);
}

export function renderSettings(container, {
  theme,
  preferences,
  onThemeChange,
  onPreferencesChange
}) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const copy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Settings";
  const description = document.createElement("p");
  description.textContent = "Personalize clocks, conversions, and translation defaults.";
  copy.append(title, description);
  heading.append(copy);

  const appearance = document.createElement("section");
  appearance.className = "settings-card";
  const appearanceTitle = document.createElement("h3");
  appearanceTitle.textContent = "Appearance";
  const appearanceDescription = document.createElement("p");
  appearanceDescription.textContent = "Choose a theme. Your preference is saved on this device.";

  const themeOptions = document.createElement("div");
  themeOptions.className = "settings-theme-options";
  themeOptions.setAttribute("role", "group");
  themeOptions.setAttribute("aria-label", "Color theme");
  for (const option of [
    { value: "light", label: "Light", icon: "☀" },
    { value: "dark", label: "Dark", icon: "☾" }
  ]) {
    const button = document.createElement("button");
    button.className = "settings-theme-option";
    button.type = "button";
    button.setAttribute("aria-pressed", String(theme === option.value));
    button.addEventListener("click", () => onThemeChange(option.value));

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = option.icon;
    const label = document.createElement("span");
    label.textContent = option.label;
    button.append(icon, label);
    themeOptions.append(button);
  }
  appearance.append(appearanceTitle, appearanceDescription, themeOptions);

  const clockSettings = document.createElement("section");
  clockSettings.className = "settings-card";
  const clockTitle = document.createElement("h3");
  clockTitle.textContent = "World Clock";
  const clockDescription = document.createElement("p");
  clockDescription.textContent = "Choose how time is displayed. The local date remains in dd/mm/yyyy format.";
  const clockFormat = createSelect("settings-select", "World Clock time format");
  for (const option of [
    { value: "12", label: "12-hour (AM/PM)" },
    { value: "24", label: "24-hour" }
  ]) {
    const item = document.createElement("option");
    item.value = option.value;
    item.textContent = option.label;
    clockFormat.append(item);
  }
  clockFormat.value = preferences.clockFormat;
  const clockStyle = createSelect("settings-select", "World Clock appearance");
  for (const option of [
    { value: "digital", label: "Digital list" },
    { value: "analog", label: "Round clock" }
  ]) {
    const item = document.createElement("option");
    item.value = option.value;
    item.textContent = option.label;
    clockStyle.append(item);
  }
  clockStyle.value = preferences.clockStyle;
  appendSetting(clockSettings, "Time format", "12-hour or 24-hour time display.", clockFormat);
  appendSetting(clockSettings, "Clock design", "Choose digital list or round analog clocks.", clockStyle);
  clockSettings.prepend(clockDescription);
  clockSettings.prepend(clockTitle);

  const converterSettings = document.createElement("section");
  converterSettings.className = "settings-card";
  const converterTitle = document.createElement("h3");
  converterTitle.textContent = "Unit Converter";
  const converterDescription = document.createElement("p");
  converterDescription.textContent = "Set the number of decimal places shown in conversion results.";
  const precision = createSelect("settings-select", "Unit Converter decimal precision");
  for (const digits of UNIT_PRECISIONS) {
    const option = document.createElement("option");
    option.value = String(digits);
    option.textContent = `${digits} decimal places`;
    precision.append(option);
  }
  precision.value = String(preferences.unitPrecision);
  appendSetting(converterSettings, "Result precision", "Applies to the result and all-units table.", precision);
  converterSettings.prepend(converterDescription);
  converterSettings.prepend(converterTitle);

  const translationSettings = document.createElement("section");
  translationSettings.className = "settings-card";
  const translationTitle = document.createElement("h3");
  translationTitle.textContent = "Translator";
  const translationDescription = document.createElement("p");
  translationDescription.textContent = "Choose the default languages used when you open Translator.";
  const sourceSelect = createSelect("settings-select", "Default source language");
  const autoOption = document.createElement("option");
  autoOption.value = "auto";
  autoOption.textContent = "Detect automatically";
  sourceSelect.append(autoOption);
  const targetSelect = createSelect("settings-select", "Default target language");
  const languagesStatus = document.createElement("p");
  languagesStatus.className = "settings-status";
  languagesStatus.setAttribute("role", "status");
  translationSettings.append(translationTitle, translationDescription);
  appendSetting(translationSettings, "Source language", "Detect automatically or choose a language.", sourceSelect);
  appendSetting(translationSettings, "Target language", "The language translations default to.", targetSelect);
  translationSettings.append(languagesStatus);

  const privacy = document.createElement("section");
  privacy.className = "settings-card";
  const privacyTitle = document.createElement("h3");
  privacyTitle.textContent = "Data and privacy";
  const privacyList = document.createElement("ul");
  privacyList.className = "settings-privacy-list";
  for (const message of [
    "Notes, clocks, theme, and preferences are stored locally in your browser.",
    "Unit conversions run locally. Screenshots are downloaded only after preview and are not stored by Productivity Hub.",
    "Translation text is sent to MyMemory only when you click Translate. Its free tier has per-request and daily limits, and submitted segments may be retained long-term; do not submit sensitive text."
  ]) {
    const item = document.createElement("li");
    item.textContent = message;
    privacyList.append(item);
  }
  privacy.append(privacyTitle, privacyList);

  const status = document.createElement("p");
  status.className = "settings-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  function save(patch) {
    const result = onPreferencesChange?.(patch);
    result?.then?.(() => {
      status.textContent = "Preference saved.";
      status.dataset.kind = "";
    }).catch?.((error) => {
      status.textContent = `Could not save preference: ${error.message}`;
      status.dataset.kind = "error";
    });
  }

  clockFormat.addEventListener("change", () => save({ clockFormat: clockFormat.value }));
  clockStyle.addEventListener("change", () => save({ clockStyle: clockStyle.value }));
  precision.addEventListener("change", () => save({ unitPrecision: Number(precision.value) }));

  const languageController = new AbortController();
  loadTranslationLanguages({ signal: languageController.signal })
    .then((languages) => {
      for (const language of languages) {
        const sourceOption = document.createElement("option");
        sourceOption.value = language.code;
        sourceOption.textContent = language.name;
        sourceSelect.append(sourceOption);

        const targetOption = document.createElement("option");
        targetOption.value = language.code;
        targetOption.textContent = language.name;
        targetSelect.append(targetOption);
      }

      const sourceIsAvailable = preferences.translatorSource === "auto"
        || languages.some((language) => language.code === preferences.translatorSource);
      sourceSelect.value = sourceIsAvailable ? preferences.translatorSource : "auto";
      const targetIsAvailable = languages.some((language) => language.code === preferences.translatorTarget);
      targetSelect.value = targetIsAvailable
        ? preferences.translatorTarget
        : (languages.some((language) => language.code === "en") ? "en" : languages[0].code);
      languagesStatus.textContent = `${languages.length} languages available.`;
      sourceSelect.addEventListener("change", () => save({
        translatorSource: sourceSelect.value,
        translatorTarget: targetSelect.value
      }));
      targetSelect.addEventListener("change", () => save({
        translatorSource: sourceSelect.value,
        translatorTarget: targetSelect.value
      }));
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        languagesStatus.textContent = `Could not load languages: ${error.message}`;
        languagesStatus.dataset.kind = "error";
      }
    });

  container.append(heading, appearance, clockSettings, converterSettings, translationSettings, privacy, status);
  return () => languageController.abort();
}
