import { renderDashboard } from "./dashboard.js";
import { renderNoteEditor, renderNotesList } from "./notes.js";
import { renderScreenshot } from "./screenshot.js";
import { renderWorldClock } from "./world-clock.js";
import { renderTranslator } from "./translator.js";
import { renderUnitConverter } from "./unit-converter.js";
import { renderSettings } from "./settings.js";
import {
  DEFAULT_PREFERENCES,
  loadAppState,
  saveNotes,
  savePreferences,
  saveTheme,
  saveWorldClocks
} from "./storage.js";

const content = document.querySelector("#app-content");
const pageTitle = document.querySelector("#page-title");
const statusMessage = document.querySelector("#status-message");
const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");
const navigationButtons = [...document.querySelectorAll("[data-view]")];

let notes = [];
let worldClocks = [];
let preferences = { ...DEFAULT_PREFERENCES };
let theme = "light";
let currentView = "dashboard";
let currentNoteId = null;
let saveTimer = null;
let saveQueue = Promise.resolve();
let latestNoteSave = Promise.resolve();
let activeEditorStatus = null;
let worldClockSaveQueue = Promise.resolve();
let preferencesSaveQueue = Promise.resolve();
let cleanupCurrentView = () => {};

function showMessage(message, kind = "info") {
  statusMessage.textContent = message;
  statusMessage.dataset.kind = kind;
  statusMessage.hidden = false;
}

function clearMessage() {
  statusMessage.textContent = "";
  statusMessage.hidden = true;
  delete statusMessage.dataset.kind;
}

function setTheme(nextTheme) {
  theme = nextTheme;
  document.documentElement.dataset.theme = theme;
  themeIcon.textContent = theme === "dark" ? "☀" : "☾";
  themeLabel.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  themeToggle.setAttribute(
    "aria-label",
    `Switch to ${theme === "dark" ? "light" : "dark"} theme`
  );
}

function persistNotes(snapshot) {
  const operation = saveQueue.then(() => saveNotes(snapshot));
  saveQueue = operation.catch(() => {});
  return operation;
}

function persistWorldClocks(snapshot) {
  const operation = worldClockSaveQueue.then(() => saveWorldClocks(snapshot));
  worldClockSaveQueue = operation.catch(() => {});
  return operation;
}

function persistPreferences(snapshot) {
  const operation = preferencesSaveQueue.then(() => savePreferences(snapshot));
  preferencesSaveQueue = operation.catch(() => {});
  return operation;
}

function updateEditorStatus(value) {
  if (activeEditorStatus) {
    activeEditorStatus(value);
  }
}

async function flushPendingSave() {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
    latestNoteSave = persistNotes(notes);
  }

  try {
    await latestNoteSave;
    updateEditorStatus("Saved");
    clearMessage();
    return true;
  } catch (error) {
    updateEditorStatus("Could not save");
    showMessage(`Your note could not be saved: ${error.message}`, "error");
    return false;
  }
}

function scheduleNoteSave(statusSetter) {
  activeEditorStatus = statusSetter;
  updateEditorStatus("Saving...");
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    latestNoteSave = persistNotes(notes);
    try {
      await latestNoteSave;
      updateEditorStatus("Saved");
      clearMessage();
    } catch (error) {
      updateEditorStatus("Could not save");
      showMessage(`Your note could not be saved: ${error.message}`, "error");
    }
  }, 250);
}

function getCurrentNote() {
  return notes.find((note) => note.id === currentNoteId);
}

function setActiveNavigation() {
  for (const button of navigationButtons) {
    const active = button.dataset.view === (currentView === "editor" ? "notes" : currentView);
    button.classList.toggle("is-active", active);
    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}

function render() {
  cleanupCurrentView();
  cleanupCurrentView = () => {};
  clearMessage();
  activeEditorStatus = null;
  setActiveNavigation();

  if (currentView === "dashboard") {
    pageTitle.textContent = "Dashboard";
    cleanupCurrentView = renderDashboard(content, {
      notes,
      worldClocks,
      preferences,
      onOpenNotes: () => navigate("notes"),
      onOpenScreenshot: () => navigate("screenshot"),
      onOpenWorldClock: () => navigate("world-clock"),
      onOpenTranslator: () => navigate("translator"),
      onOpenUnitConverter: () => navigate("unit-converter")
    });
    return;
  }

  if (currentView === "notes") {
    pageTitle.textContent = "Quick Notes";
    renderNotesList(content, {
      notes,
      onCreate: createNote,
      onOpen: openNote,
      onDelete: deleteNote
    });
    return;
  }

  if (currentView === "screenshot") {
    pageTitle.textContent = "Screenshot";
    renderScreenshot(content);
    return;
  }

  if (currentView === "world-clock") {
    pageTitle.textContent = "World Clock";
    cleanupCurrentView = renderWorldClock(content, {
      clocks: worldClocks,
      preferences,
      onAdd: addWorldClock,
      onRemove: removeWorldClock,
      onReorder: reorderWorldClocks
    });
    return;
  }

  if (currentView === "translator") {
    pageTitle.textContent = "Translator";
    cleanupCurrentView = renderTranslator(content, {
      preferences,
      onPreferencesChange: updatePreferences
    });
    return;
  }

  if (currentView === "unit-converter") {
    pageTitle.textContent = "Unit Converter";
    cleanupCurrentView = renderUnitConverter(content, {
      preferences,
      onPreferencesChange: updatePreferences
    });
    return;
  }

  if (currentView === "settings") {
    pageTitle.textContent = "Settings";
    cleanupCurrentView = renderSettings(content, {
      theme,
      preferences,
      onThemeChange: changeTheme,
      onPreferencesChange: updatePreferences
    });
    return;
  }

  pageTitle.textContent = "Edit note";
  const note = getCurrentNote();
  if (!note) {
    currentView = "notes";
    render();
    return;
  }
  renderNoteEditor(content, {
    note,
    onBack: () => navigate("notes"),
    onChange: ({ title, content: noteContent, setStatus }) => {
      const currentNote = getCurrentNote();
      if (!currentNote) {
        return;
      }
      currentNote.title = title;
      currentNote.content = noteContent;
      currentNote.updatedAt = new Date().toISOString();
      scheduleNoteSave(setStatus);
    }
  });
}

async function reorderWorldClocks(sourceZone, targetZone) {
  const sourceIndex = worldClocks.indexOf(sourceZone);
  const targetIndex = worldClocks.indexOf(targetZone);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
    return;
  }

  const previousClocks = worldClocks;
  const reordered = [...worldClocks];
  const [moved] = reordered.splice(sourceIndex, 1);
  reordered.splice(targetIndex, 0, moved);
  worldClocks = reordered;
  render();
  try {
    await persistWorldClocks(worldClocks);
    clearMessage();
  } catch (error) {
    worldClocks = previousClocks;
    render();
    showMessage(`The clock order could not be saved: ${error.message}`, "error");
  }
}

async function addWorldClock(timeZone) {
  if (worldClocks.includes(timeZone)) {
    return;
  }

  const previousClocks = worldClocks;
  worldClocks = [...worldClocks, timeZone];
  render();
  try {
    await persistWorldClocks(worldClocks);
    clearMessage();
  } catch (error) {
    worldClocks = previousClocks;
    render();
    showMessage(`The clock could not be saved: ${error.message}`, "error");
  }
}

async function removeWorldClock(timeZone) {
  const previousClocks = worldClocks;
  worldClocks = worldClocks.filter((clock) => clock !== timeZone);
  if (worldClocks.length === previousClocks.length) {
    return;
  }

  render();
  try {
    await persistWorldClocks(worldClocks);
    clearMessage();
  } catch (error) {
    worldClocks = previousClocks;
    render();
    showMessage(`The clock could not be removed: ${error.message}`, "error");
  }
}

async function changeTheme(nextTheme) {
  if (nextTheme === theme) {
    return;
  }
  const previousTheme = theme;
  setTheme(nextTheme);
  try {
    await saveTheme(nextTheme);
    clearMessage();
    if (currentView === "settings") {
      render();
    }
  } catch (error) {
    setTheme(previousTheme);
    if (currentView === "settings") {
      render();
    }
    showMessage(`The theme could not be saved: ${error.message}`, "error");
  }
}

async function updatePreferences(patch) {
  const previousPreferences = preferences;
  const nextPreferences = { ...preferences, ...patch };
  preferences = nextPreferences;
  try {
    await persistPreferences(nextPreferences);
    clearMessage();
  } catch (error) {
    if (preferences === nextPreferences) {
      preferences = previousPreferences;
      if (currentView === "settings") {
        render();
      }
    }
    showMessage(`The preferences could not be saved: ${error.message}`, "error");
    throw error;
  }
}

async function navigate(view) {
  if (currentView === "editor" && !(await flushPendingSave())) {
    return;
  }
  currentView = view;
  currentNoteId = null;
  render();
}

async function createNote() {
  const now = new Date().toISOString();
  const note = {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    createdAt: now,
    updatedAt: now
  };
  notes = [note, ...notes];
  try {
    await persistNotes(notes);
    clearMessage();
    currentNoteId = note.id;
    currentView = "editor";
    render();
  } catch (error) {
    notes = notes.filter((savedNote) => savedNote.id !== note.id);
    render();
    showMessage(`A new note could not be created: ${error.message}`, "error");
  }
}

async function openNote(noteId) {
  currentNoteId = noteId;
  currentView = "editor";
  render();
}

async function deleteNote(noteId) {
  const note = notes.find((item) => item.id === noteId);
  if (!note) {
    return;
  }
  if (!window.confirm(`Permanently delete "${note.title.trim() || "Untitled note"}"?`)) {
    return;
  }

  const previousNotes = notes;
  notes = notes.filter((item) => item.id !== noteId);
  render();
  try {
    await persistNotes(notes);
    clearMessage();
  } catch (error) {
    notes = previousNotes;
    render();
    showMessage(`The note could not be deleted: ${error.message}`, "error");
  }
}

themeToggle.addEventListener("click", () => {
  changeTheme(theme === "dark" ? "light" : "dark");
});

for (const button of navigationButtons) {
  button.addEventListener("click", () => {
    navigate(button.dataset.view);
  });
}

window.addEventListener("pagehide", () => {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
    persistNotes(notes).catch((error) => {
      console.error("Could not save the note before the popup closed.", error);
    });
  }
});

async function start() {
  try {
    const state = await loadAppState();
    notes = state.notes;
    worldClocks = state.worldClocks;
    preferences = state.preferences;
    setTheme(state.theme);
    render();
  } catch (error) {
    setTheme("light");
    content.replaceChildren();
    const errorPanel = document.createElement("div");
    errorPanel.className = "error-state";
    errorPanel.textContent = `Productivity Hub could not load its saved data: ${error.message}`;
    content.append(errorPanel);
  }
}

start();
