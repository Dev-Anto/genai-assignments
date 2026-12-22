import { WORLD_CLOCK_ZONES } from "./world-clock-zones.js";
import { isValidUnitSettings } from "./units-data.js";

const NOTES_KEY = "notes";
const THEME_KEY = "theme";
const WORLD_CLOCKS_KEY = "worldClocks";
const PREFERENCES_KEY = "preferences";
const SUPPORTED_CLOCK_ZONES = new Set(WORLD_CLOCK_ZONES.map((zone) => zone.id));
export const DEFAULT_PREFERENCES = {
  clockFormat: "12",
  clockStyle: "digital",
  unitCategory: "length",
  unitFrom: "m",
  unitTo: "km",
  unitPrecision: 4,
  translatorSource: "auto",
  translatorTarget: "es",
  screenshotFormat: "png"
};

function isValidNote(note) {
  return note !== null
    && typeof note === "object"
    && typeof note.id === "string"
    && typeof note.title === "string"
    && typeof note.content === "string"
    && typeof note.createdAt === "string"
    && !Number.isNaN(Date.parse(note.createdAt))
    && typeof note.updatedAt === "string"
    && !Number.isNaN(Date.parse(note.updatedAt));
}

function isValidWorldClocks(clocks) {
  return Array.isArray(clocks)
    && clocks.every((timeZone) => typeof timeZone === "string" && SUPPORTED_CLOCK_ZONES.has(timeZone))
    && new Set(clocks).size === clocks.length;
}

function isValidPreferences(preferences) {
  return preferences !== null
    && typeof preferences === "object"
    && (preferences.clockFormat === "12" || preferences.clockFormat === "24")
    && (preferences.clockStyle === "digital" || preferences.clockStyle === "analog")
    && isValidUnitSettings(preferences)
    && (preferences.translatorSource === "auto"
      || (typeof preferences.translatorSource === "string" && /^[a-z]{2,3}(?:-[A-Za-z0-9]+)*$/.test(preferences.translatorSource)))
    && typeof preferences.translatorTarget === "string"
    && /^[a-z]{2,3}(?:-[A-Za-z0-9]+)*$/.test(preferences.translatorTarget)
    && preferences.screenshotFormat === "png";
}

export async function loadAppState() {
  const stored = await chrome.storage.local.get([
    NOTES_KEY,
    THEME_KEY,
    WORLD_CLOCKS_KEY,
    PREFERENCES_KEY
  ]);
  const notes = stored[NOTES_KEY] === undefined ? [] : stored[NOTES_KEY];
  const theme = stored[THEME_KEY] === undefined ? "light" : stored[THEME_KEY];
  const worldClocks = stored[WORLD_CLOCKS_KEY] === undefined ? [] : stored[WORLD_CLOCKS_KEY];
  const preferences = {
    ...DEFAULT_PREFERENCES,
    ...(stored[PREFERENCES_KEY] === undefined ? {} : stored[PREFERENCES_KEY])
  };

  if (!Array.isArray(notes) || !notes.every(isValidNote)) {
    throw new Error("Saved notes have an invalid format. The stored data was not changed.");
  }
  if (theme !== "light" && theme !== "dark") {
    throw new Error("The saved theme is invalid. The stored data was not changed.");
  }
  if (!isValidWorldClocks(worldClocks)) {
    throw new Error("Saved world clocks have an invalid format. The stored data was not changed.");
  }
  if (!isValidPreferences(preferences)) {
    throw new Error("Saved application preferences have an invalid format. The stored data was not changed.");
  }

  return { notes, theme, worldClocks, preferences };
}

export function saveNotes(notes) {
  return chrome.storage.local.set({ [NOTES_KEY]: notes });
}

export function saveTheme(theme) {
  return chrome.storage.local.set({ [THEME_KEY]: theme });
}

export function saveWorldClocks(worldClocks) {
  return chrome.storage.local.set({ [WORLD_CLOCKS_KEY]: worldClocks });
}

export function savePreferences(preferences) {
  return chrome.storage.local.set({ [PREFERENCES_KEY]: preferences });
}
