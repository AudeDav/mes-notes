const STORAGE_KEY = "notes-app.notes";

const notesListEl = document.getElementById("notes-list");
const emptyListMessageEl = document.getElementById("empty-list-message");
const searchInputEl = document.getElementById("search-input");
const newNoteBtn = document.getElementById("new-note-btn");
const emptyStateNewBtn = document.getElementById("empty-state-new-btn");
const editorEmptyStateEl = document.getElementById("editor-empty-state");
const editorContentEl = document.getElementById("editor-content");
const noteTitleInput = document.getElementById("note-title");
const noteBodyInput = document.getElementById("note-body");
const deleteNoteBtn = document.getElementById("delete-note-btn");
const lastUpdatedEl = document.getElementById("last-updated");
const noteTagsEl = document.getElementById("note-tags");
const tagFormEl = document.getElementById("tag-form");
const tagInputEl = document.getElementById("tag-input");
const tagSuggestionsEl = document.getElementById("tag-suggestions");
const tagFilterChipsEl = document.getElementById("tag-filter-chips");

let notes = loadNotes();
let activeNoteId = null;
let searchQuery = "";
let saveTimeout = null;
let activeTagFilters = [];

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return parsed.map((n) => ({
      ...n,
      tags: Array.isArray(n.tags) ? n.tags : []
    }));
  } catch (e) {
    console.error("Impossible de lire les notes enregistrées :", e);
    return [];
  }
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createNote() {
  const note = {
    id: generateId(),
    title: "",
    content: "",
    tags: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  notes.unshift(note);
  saveNotes();
  activeNoteId = note.id;
  renderNotesList();
  renderEditor();
  noteTitleInput.focus();
}

function deleteNote(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;
  const label = note.title.trim() || "cette note";
  if (!confirm(`Supprimer "${label}" ? Cette action est irréversible.`)) return;

  notes = notes.filter((n) => n.id !== id);
  saveNotes();
  if (activeNoteId === id) {
    activeNoteId = null;
  }
  renderNotesList();
  renderEditor();
}

function selectNote(id) {
  activeNoteId = id;
  renderNotesList();
  renderEditor();
}

function updateActiveNote() {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  note.title = noteTitleInput.value;
  note.content = noteBodyInput.value;
  note.updatedAt = Date.now();
  saveNotes();
  renderNotesList();
  renderLastUpdated(note);
}

function scheduleSave() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(updateActiveNote, 300);
}

function getTagHue(tag) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 360;
}

function getAllTags() {
  const set = new Set();
  notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
  return [...set].sort((a, b) => a.localeCompare(b, "fr"));
}

function addTagToActiveNote(rawTag) {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  const tag = rawTag.trim().replace(/\s+/g, " ");
  if (!tag) return;
  const exists = note.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
  if (exists) return;
  note.tags.push(tag);
  note.updatedAt = Date.now();
  saveNotes();
  renderNotesList();
  renderTagEditor(note);
}

function removeTagFromActiveNote(tag) {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  note.tags = note.tags.filter((t) => t !== tag);
  note.updatedAt = Date.now();
  saveNotes();
  renderNotesList();
  renderTagEditor(note);
}

function renderTagEditor(note) {
  noteTagsEl.innerHTML = "";
  note.tags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.style.setProperty("--tag-hue", getTagHue(tag));
    chip.textContent = tag;

    const removeBtn = document.createElement("button");
    removeBtn.className = "tag-chip-remove";
    removeBtn.textContent = "×";
    removeBtn.setAttribute("aria-label", `Retirer la catégorie ${tag}`);
    removeBtn.addEventListener("click", () => removeTagFromActiveNote(tag));

    chip.appendChild(removeBtn);
    noteTagsEl.appendChild(chip);
  });

  renderTagSuggestions();
}

function renderTagSuggestions() {
  tagSuggestionsEl.innerHTML = "";
  getAllTags().forEach((tag) => {
    const option = document.createElement("option");
    option.value = tag;
    tagSuggestionsEl.appendChild(option);
  });
}

function renderTagFilterChips() {
  const allTags = getAllTags();
  activeTagFilters = activeTagFilters.filter((t) => allTags.includes(t));

  tagFilterChipsEl.innerHTML = "";
  tagFilterChipsEl.hidden = allTags.length === 0;

  allTags.forEach((tag) => {
    const btn = document.createElement("button");
    btn.className = "tag-filter-chip" + (activeTagFilters.includes(tag) ? " active" : "");
    btn.style.setProperty("--tag-hue", getTagHue(tag));
    btn.textContent = tag;
    btn.addEventListener("click", () => toggleTagFilter(tag));
    tagFilterChipsEl.appendChild(btn);
  });
}

function toggleTagFilter(tag) {
  if (activeTagFilters.includes(tag)) {
    activeTagFilters = activeTagFilters.filter((t) => t !== tag);
  } else {
    activeTagFilters.push(tag);
  }
  renderNotesList();
}

function getFilteredNotes() {
  const query = searchQuery.trim().toLowerCase();
  let sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

  if (query) {
    sorted = sorted.filter((n) =>
      n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)
    );
  }

  if (activeTagFilters.length > 0) {
    sorted = sorted.filter((n) =>
      activeTagFilters.every((tag) => n.tags.includes(tag))
    );
  }

  return sorted;
}

function renderNotesList() {
  renderTagFilterChips();
  const filtered = getFilteredNotes();
  notesListEl.innerHTML = "";

  emptyListMessageEl.hidden = notes.length !== 0;
  if (notes.length === 0) {
    return;
  }

  if (filtered.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-message";
    li.textContent = "Aucun résultat pour cette recherche.";
    notesListEl.appendChild(li);
    return;
  }

  filtered.forEach((note) => {
    const li = document.createElement("li");
    li.className = "note-item" + (note.id === activeNoteId ? " active" : "");
    li.dataset.id = note.id;

    const title = document.createElement("p");
    title.className = "note-item-title";
    title.textContent = note.title.trim() || "Sans titre";

    const preview = document.createElement("p");
    preview.className = "note-item-preview";
    preview.textContent = note.content.trim() || "Aucun contenu";

    li.appendChild(title);
    li.appendChild(preview);

    if (note.tags.length > 0) {
      const tagsRow = document.createElement("div");
      tagsRow.className = "note-item-tags";
      note.tags.forEach((tag) => {
        const badge = document.createElement("span");
        badge.className = "tag-badge";
        badge.style.setProperty("--tag-hue", getTagHue(tag));
        badge.textContent = tag;
        tagsRow.appendChild(badge);
      });
      li.appendChild(tagsRow);
    }

    const date = document.createElement("span");
    date.className = "note-item-date";
    date.textContent = formatDate(note.updatedAt);
    li.appendChild(date);

    li.addEventListener("click", () => selectNote(note.id));
    notesListEl.appendChild(li);
  });
}

function renderLastUpdated(note) {
  lastUpdatedEl.textContent = "Modifiée le " + formatDate(note.updatedAt);
}

function renderEditor() {
  const note = notes.find((n) => n.id === activeNoteId);

  if (!note) {
    editorEmptyStateEl.hidden = false;
    editorContentEl.hidden = true;
    return;
  }

  editorEmptyStateEl.hidden = true;
  editorContentEl.hidden = false;
  noteTitleInput.value = note.title;
  noteBodyInput.value = note.content;
  tagInputEl.value = "";
  renderTagEditor(note);
  renderLastUpdated(note);
}

newNoteBtn.addEventListener("click", createNote);
emptyStateNewBtn.addEventListener("click", createNote);
deleteNoteBtn.addEventListener("click", () => {
  if (activeNoteId) deleteNote(activeNoteId);
});

noteTitleInput.addEventListener("input", scheduleSave);
noteBodyInput.addEventListener("input", scheduleSave);

tagFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  addTagToActiveNote(tagInputEl.value);
  tagInputEl.value = "";
});

searchInputEl.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderNotesList();
});

renderNotesList();
renderEditor();
