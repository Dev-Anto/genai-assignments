import { formatWorldClock } from "./world-clock.js";
import { WORLD_CLOCK_ZONES } from "./world-clock-zones.js";

function createPanel(titleText, actionLabel, onAction) {
  const panel = document.createElement("section");
  panel.className = "dashboard-panel";
  const header = document.createElement("div");
  header.className = "dashboard-panel-heading";
  const title = document.createElement("h3");
  title.textContent = titleText;
  const action = document.createElement("button");
  action.className = "text-button";
  action.type = "button";
  action.textContent = actionLabel;
  action.addEventListener("click", onAction);
  header.append(title, action);
  panel.append(header);
  return panel;
}

export function renderDashboard(container, {
  notes,
  worldClocks,
  preferences,
  onOpenNotes,
  onOpenScreenshot,
  onOpenWorldClock,
  onOpenTranslator,
  onOpenUnitConverter
}) {
  container.replaceChildren();

  const welcome = document.createElement("div");
  welcome.className = "welcome";
  const heading = document.createElement("h2");
  heading.textContent = "A little more focus, all in one place.";
  const description = document.createElement("p");
  description.textContent = "Your tools and recent activity, ready without leaving the browser.";
  welcome.append(heading, description);

  const summaries = document.createElement("div");
  summaries.className = "dashboard-summaries";

  const notesPanel = createPanel("Recent notes", "All notes", onOpenNotes);
  const recentNotes = notes.slice()
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, 3);
  if (recentNotes.length) {
    const noteList = document.createElement("div");
    noteList.className = "dashboard-note-list";
    for (const note of recentNotes) {
      const item = document.createElement("article");
      item.className = "dashboard-note";
      const noteTitle = document.createElement("strong");
      noteTitle.textContent = note.title.trim() || "Untitled note";
      const preview = document.createElement("p");
      preview.textContent = note.content.trim().replace(/\s+/g, " ").slice(0, 100) || "No content yet";
      const modified = document.createElement("time");
      modified.dateTime = note.updatedAt;
      modified.textContent = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date(note.updatedAt));
      item.append(noteTitle, preview, modified);
      noteList.append(item);
    }
    notesPanel.append(noteList);
  } else {
    const empty = document.createElement("p");
    empty.className = "dashboard-empty";
    empty.textContent = "Your saved notes will appear here.";
    notesPanel.append(empty);
  }

  const clocksPanel = createPanel("World clocks", "Manage clocks", onOpenWorldClock);
  const clockCount = document.createElement("p");
  clockCount.className = "dashboard-panel-description";
  clockCount.textContent = `${worldClocks.length} configured ${worldClocks.length === 1 ? "clock" : "clocks"}`;
  clocksPanel.append(clockCount);
  const clockList = document.createElement("div");
  clockList.className = "dashboard-clock-list";
  const clockEntries = worldClocks.slice(0, 3).map((timeZone) => {
    const zone = WORLD_CLOCK_ZONES.find((item) => item.id === timeZone);
    if (!zone) {
      return null;
    }
    const item = document.createElement("div");
    item.className = "dashboard-clock";
    const location = document.createElement("span");
    location.textContent = `${zone.city}, ${zone.country}`;
    const time = document.createElement("time");
    item.append(location, time);
    clockList.append(item);
    return { time, timeZone };
  }).filter(Boolean);

  if (worldClocks.length) {
    clocksPanel.append(clockList);
  } else {
    const empty = document.createElement("p");
    empty.className = "dashboard-empty";
    empty.textContent = "Add a time zone to keep it in view here.";
    clocksPanel.append(empty);
  }
  summaries.append(notesPanel, clocksPanel);

  const cards = document.createElement("div");
  cards.className = "feature-grid";
  const toolsHeading = document.createElement("h2");
  toolsHeading.className = "dashboard-tools-heading";
  toolsHeading.textContent = "Your tools";

  const features = [
    {
      icon: "▤",
      title: "Quick Notes",
      description: "Create, search, edit, and auto-save notes locally.",
      onOpen: onOpenNotes
    },
    {
      icon: "▣",
      title: "Screenshot",
      description: "Capture a region or visible page, preview it, then download.",
      onOpen: onOpenScreenshot
    },
    {
      icon: "◷",
      title: "World Clock",
      description: "Search, add, reorder, and display clocks in your chosen style.",
      onOpen: onOpenWorldClock
    },
    {
      icon: "文",
      title: "Translator",
      description: "Detect the source language and translate with MyMemory.",
      onOpen: onOpenTranslator
    },
    {
      icon: "↔",
      title: "Unit Converter",
      description: "Convert 14 categories and compare equivalent units.",
      onOpen: onOpenUnitConverter
    }
  ];

  for (const feature of features) {
    const card = document.createElement("button");
    card.className = "feature-card";
    card.type = "button";
    card.addEventListener("click", feature.onOpen);

    const icon = document.createElement("span");
    icon.className = "feature-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = feature.icon;

    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = feature.title;
    const details = document.createElement("span");
    details.textContent = feature.description;
    copy.append(title, details);
    card.append(icon, copy);
    cards.append(card);
  }

  container.append(welcome, summaries, toolsHeading, cards);

  function updateClocks() {
    const now = new Date();
    for (const clock of clockEntries) {
      const formatted = formatWorldClock(now, clock.timeZone, preferences.clockFormat);
      clock.time.textContent = formatted.time;
      clock.time.dateTime = now.toISOString();
    }
  }

  updateClocks();
  const timer = clockEntries.length ? setInterval(updateClocks, 1000) : null;
  return () => {
    if (timer !== null) {
      clearInterval(timer);
    }
  };
}
