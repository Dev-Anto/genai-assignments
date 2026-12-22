function formatUpdatedAt(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(timestamp));
}

function createEmptyState(title, message) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const detail = document.createElement("span");
  detail.textContent = message;
  empty.append(heading, detail);
  return empty;
}

function renderNoteRows(list, notes, query, onOpen, onDelete) {
  list.replaceChildren();
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingNotes = notes
    .filter((note) => !normalizedQuery
      || note.title.toLocaleLowerCase().includes(normalizedQuery)
      || note.content.toLocaleLowerCase().includes(normalizedQuery))
    .slice()
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));

  if (matchingNotes.length === 0) {
    list.append(normalizedQuery
      ? createEmptyState("No matching notes", "Try another search phrase.")
      : createEmptyState("No notes yet", "Create a note to keep an idea close at hand."));
    return;
  }

  for (const note of matchingNotes) {
    const row = document.createElement("article");
    row.className = "note-row";

    const openButton = document.createElement("button");
    openButton.className = "note-open";
    openButton.type = "button";
    openButton.addEventListener("click", () => onOpen(note.id));

    const title = document.createElement("strong");
    title.textContent = note.title.trim() || "Untitled note";
    const preview = document.createElement("span");
    preview.className = "note-preview";
    preview.textContent = note.content.trim().replace(/\s+/g, " ") || "No content";
    openButton.append(title, preview);

    const date = document.createElement("span");
    date.className = "note-meta";
    date.textContent = `Edited ${formatUpdatedAt(note.updatedAt)}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${note.title.trim() || "untitled note"}`);
    deleteButton.addEventListener("click", () => onDelete(note.id));

    row.append(openButton, date, deleteButton);
    list.append(row);
  }
}

export function renderNotesList(container, { notes, onCreate, onOpen, onDelete }) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const copy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Your notes";
  const description = document.createElement("p");
  description.textContent = "Search your notes or start a fresh one.";
  copy.append(title, description);

  const createButton = document.createElement("button");
  createButton.className = "primary-button";
  createButton.type = "button";
  createButton.textContent = "+ New note";
  createButton.addEventListener("click", onCreate);
  heading.append(copy, createButton);

  const searchWrap = document.createElement("label");
  searchWrap.className = "search-wrap";
  const search = document.createElement("input");
  search.className = "search-input";
  search.type = "search";
  search.placeholder = "Search titles and note content";
  search.setAttribute("aria-label", "Search notes");
  searchWrap.append(search);

  const list = document.createElement("div");
  list.className = "notes-list";
  search.addEventListener("input", () => {
    renderNoteRows(list, notes, search.value, onOpen, onDelete);
  });

  container.append(heading, searchWrap, list);
  renderNoteRows(list, notes, search.value, onOpen, onDelete);
}

export function renderNoteEditor(container, { note, onBack, onChange }) {
  container.replaceChildren();

  const header = document.createElement("div");
  header.className = "editor-header";

  const backButton = document.createElement("button");
  backButton.className = "back-button";
  backButton.type = "button";
  backButton.textContent = "← Notes";
  backButton.addEventListener("click", onBack);

  const status = document.createElement("span");
  status.className = "editor-status";
  status.setAttribute("role", "status");
  status.textContent = "Saved";
  header.append(backButton, status);

  const title = document.createElement("input");
  title.className = "editor-title";
  title.type = "text";
  title.maxLength = 200;
  title.placeholder = "Note title";
  title.setAttribute("aria-label", "Note title");
  title.value = note.title;

  const content = document.createElement("textarea");
  content.className = "editor-content";
  content.placeholder = "Write something worth remembering...";
  content.setAttribute("aria-label", "Note content");
  content.value = note.content;

  const notifyChange = () => onChange({
    title: title.value,
    content: content.value,
    setStatus(value) {
      status.textContent = value;
    }
  });
  title.addEventListener("input", notifyChange);
  content.addEventListener("input", notifyChange);

  container.append(header, title, content);
  title.focus();
  title.setSelectionRange(title.value.length, title.value.length);
}
