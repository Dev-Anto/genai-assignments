import { WORLD_CLOCK_ZONES } from "./world-clock-zones.js";

function createEmptyState() {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  const heading = document.createElement("strong");
  heading.textContent = "No clocks yet";
  const detail = document.createElement("span");
  detail.textContent = "Search for a city or time zone to add your first clock.";
  empty.append(heading, detail);
  return empty;
}

function getParts(formatter, date) {
  return Object.fromEntries(formatter.formatToParts(date)
    .filter((part) => part.type !== "literal")
    .map((part) => [part.type, part.value]));
}

export function formatWorldClock(date, timeZone, clockFormat = "12") {
  const use12Hour = clockFormat === "12";
  const timeParts = getParts(new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: use12Hour ? "h12" : "h23"
  }), date);
  const dateParts = getParts(new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }), date);

  return {
    time: `${timeParts.hour}:${timeParts.minute}:${timeParts.second}${use12Hour ? ` ${timeParts.dayPeriod}` : ""}`,
    date: `${dateParts.weekday}, ${dateParts.day}/${dateParts.month}/${dateParts.year}`,
    hour: Number(timeParts.hour) % 12,
    minute: Number(timeParts.minute),
    second: Number(timeParts.second)
  };
}

function createClockCard(timeZone, onRemove, onReorder, clockStyle) {
  const zone = WORLD_CLOCK_ZONES.find((item) => item.id === timeZone);
  if (!zone) {
    throw new Error(`Unsupported time zone: ${timeZone}`);
  }

  const card = document.createElement("article");
  card.className = `clock-card${clockStyle === "analog" ? " is-analog" : ""}`;
  card.draggable = true;
  card.setAttribute("aria-label", `${zone.city}, ${zone.country}. Drag to reorder.`);

  const header = document.createElement("div");
  header.className = "clock-card-header";
  const location = document.createElement("div");
  const city = document.createElement("h3");
  city.className = "clock-city";
  city.textContent = zone.city;
  const country = document.createElement("p");
  country.className = "clock-country";
  country.textContent = zone.country;
  location.append(city, country);

  const removeButton = document.createElement("button");
  removeButton.className = "danger-button clock-remove";
  removeButton.type = "button";
  removeButton.textContent = "Remove";
  removeButton.setAttribute("aria-label", `Remove ${zone.city}, ${zone.country}`);
  removeButton.addEventListener("click", () => onRemove(timeZone));
  header.append(location, removeButton);

  const zoneId = document.createElement("p");
  zoneId.className = "clock-zone-id";
  zoneId.textContent = timeZone.replaceAll("_", " ");

  const time = document.createElement("time");
  time.className = "clock-time";
  time.setAttribute("aria-label", `Current local time in ${zone.city}`);
  const date = document.createElement("p");
  date.className = "clock-date";
  date.setAttribute("aria-label", `Local weekday and date in ${zone.city}, day/month/year format`);

  const analogFace = document.createElement("div");
  analogFace.className = "analog-clock-face";
  analogFace.setAttribute("aria-hidden", "true");
  const hands = {};
  for (const [name, className] of [
    ["hour", "analog-hour-hand"],
    ["minute", "analog-minute-hand"],
    ["second", "analog-second-hand"]
  ]) {
    const hand = document.createElement("span");
    hand.className = className;
    hands[name] = hand;
    analogFace.append(hand);
  }

  card.append(header, zoneId, time, date, analogFace);
  card.addEventListener("dragstart", (event) => {
    event.dataTransfer?.setData("text/plain", timeZone);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
    }
    card.classList.add("is-dragging");
  });
  card.addEventListener("dragend", () => card.classList.remove("is-dragging"));
  card.addEventListener("dragover", (event) => {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
  });
  card.addEventListener("drop", (event) => {
    event.preventDefault();
    const movedZone = event.dataTransfer?.getData("text/plain");
    if (movedZone && movedZone !== timeZone) {
      onReorder(movedZone, timeZone);
    }
  });

  return { card, time, date, timeZone, hands };
}

export function renderWorldClock(container, {
  clocks,
  preferences,
  onAdd,
  onRemove,
  onReorder
}) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const copy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Your world clocks";
  const description = document.createElement("p");
  description.textContent = "Search and add time zones. Drag clocks to arrange them.";
  copy.append(title, description);
  heading.append(copy);

  const controls = document.createElement("div");
  controls.className = "world-clock-controls";
  const search = document.createElement("input");
  search.className = "clock-search";
  search.type = "search";
  search.placeholder = "Search city, country, or time zone";
  search.setAttribute("aria-label", "Search time zones");

  const select = document.createElement("select");
  select.className = "clock-timezone-select";
  select.setAttribute("aria-label", "Choose a time zone");

  const addButton = document.createElement("button");
  addButton.className = "primary-button clock-add-button";
  addButton.type = "button";
  addButton.textContent = "Add clock";
  addButton.disabled = true;

  const sortedZones = WORLD_CLOCK_ZONES.slice()
    .sort((left, right) => left.city.localeCompare(right.city));
  const usedZones = new Set(clocks);

  function populateZones() {
    const searchTerm = search.value.trim().toLocaleLowerCase();
    const previousSelection = select.value;
    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a city and time zone";
    placeholder.disabled = true;
    placeholder.selected = true;
    select.append(placeholder);

    for (const zone of sortedZones) {
      if (usedZones.has(zone.id)) {
        continue;
      }
      const searchText = `${zone.city} ${zone.country} ${zone.id}`.toLocaleLowerCase();
      if (searchTerm && !searchText.includes(searchTerm)) {
        continue;
      }
      const option = document.createElement("option");
      option.value = zone.id;
      option.textContent = `${zone.city}, ${zone.country} — ${zone.id}`;
      select.append(option);
    }

    if (previousSelection && [...select.options].some((option) => option.value === previousSelection)) {
      select.value = previousSelection;
    }
    addButton.disabled = !select.value;
  }

  search.addEventListener("input", populateZones);
  select.addEventListener("change", () => {
    addButton.disabled = !select.value;
  });
  addButton.addEventListener("click", () => {
    if (select.value) {
      onAdd(select.value);
    }
  });
  controls.append(search, select, addButton);
  populateZones();

  const count = document.createElement("p");
  count.className = "clock-count";
  count.textContent = `${clocks.length} ${clocks.length === 1 ? "clock" : "clocks"}`;

  const list = document.createElement("div");
  list.className = "world-clock-list";
  const cards = clocks.map((timeZone) => createClockCard(timeZone, onRemove, onReorder, preferences.clockStyle));
  if (cards.length) {
    for (const item of cards) {
      list.append(item.card);
    }
  } else {
    list.append(createEmptyState());
  }

  container.append(heading, controls, count, list);

  function updateClocks() {
    const now = new Date();
    for (const clock of cards) {
      const formatted = formatWorldClock(now, clock.timeZone, preferences.clockFormat);
      clock.time.textContent = formatted.time;
      clock.time.dateTime = now.toISOString();
      clock.date.textContent = formatted.date;
      clock.hands.hour.style.transform = `rotate(${formatted.hour * 30 + formatted.minute / 2}deg)`;
      clock.hands.minute.style.transform = `rotate(${formatted.minute * 6 + formatted.second / 10}deg)`;
      clock.hands.second.style.transform = `rotate(${formatted.second * 6}deg)`;
    }
  }

  updateClocks();
  const timer = setInterval(updateClocks, 1000);
  return () => clearInterval(timer);
}
