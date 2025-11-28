const form = document.getElementById("builderForm");
const queryOutput = document.getElementById("queryOutput");
const chipTray = document.getElementById("chipTray");
const copyBtn = document.getElementById("copyQuery");
const googleBtn = document.getElementById("openGoogle");
const historyList = document.getElementById("historyList");
const resetBtn = document.getElementById("resetForm");
const exportBtn = document.getElementById("exportHistory");
const presetList = document.getElementById("presetList");
const intentSelect = document.getElementById("intentSelect");

const HISTORY_KEY = "gde-history";
const MAX_HISTORY = 10;

const presetDorks = [
  {
    title: "Open FTP indexes",
    description: "Find exposed FTP directories with documents",
    fields: {
      keywords: '"index of" ftp "backup" (pdf|doc|xls)',
      inurl: "ftp",
    },
  },
  {
    title: "Public budget spreadsheets",
    description: "Target XLS/XLSX docs hosted on gov domains",
    fields: {
      site: "gov",
      filetype: "xls",
      keywords: '"budget"',
    },
  },
  {
    title: "Password exports",
    description: "Search for csv/json password dumps",
    fields: {
      keywords: '"password" "login"',
      filetype: "csv",
      exclude: "-github",
    },
  },
  {
    title: "Exposed admin panels",
    description: "Generic login portals with no auth",
    fields: {
      intitle: 'index of "admin login"',
      inurl: "admin",
    },
  },
  {
    title: "Database dumps",
    description: "Look for SQL dumps or database backups",
    fields: {
      keywords: '"-- phpMyAdmin SQL Dump" OR "INSERT INTO"',
      filetype: "sql",
    },
  },
  {
    title: "Open cloud storage",
    description: "Loose Google Drive/Docs files",
    fields: {
      site: "docs.google.com",
      keywords: '"confidential"',
      exclude: "-template",
    },
  },
];

const intentPresets = {
  indexes: {
    inurl: "index",
    keywords: '"index of" (pdf|doc|zip)',
  },
  docs: {
    filetype: "pdf",
    keywords: '"confidential" OR "internal"',
  },
  credentials: {
    intext: '"password" "username"',
    filetype: "txt",
  },
  cameras: {
    inurl: "view.shtml",
    intitle: '"Live View / - AXIS"',
  },
  backups: {
    filetype: "sql",
    keywords: '"dump" OR "backup"',
  },
  code: {
    site: "pastebin.com",
    keywords: '"api_key" OR "token"',
  },
};

const formFields = [
  "keywords",
  "site",
  "filetype",
  "intitle",
  "inurl",
  "intext",
  "exclude",
  "cache",
  "time",
  "region",
  "autocomplete",
];

function getFormState() {
  const state = {};
  formFields.forEach((field) => {
    state[field] = form.elements[field]?.value || "";
  });
  return state;
}

function setFormState(state = {}, { reset = true } = {}) {
  if (reset) {
    form.reset();
  }
  formFields.forEach((field) => {
    if (field in state && form.elements[field]) {
      form.elements[field].value = state[field];
    }
  });
  buildQueryFromForm();
}

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? [];
    return stored.map((entry) => {
      if (typeof entry === "string") {
        return { query: entry, fields: {} };
      }
      return entry;
    });
  } catch (err) {
    console.error("History load failed", err);
    return [];
  }
}

function saveHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
}

function renderHistory() {
  const entries = loadHistory();
  historyList.innerHTML = "";
  entries.forEach(({ query, fields }) => {
    const button = document.createElement("button");
    button.textContent = query;
    button.addEventListener("click", () => {
      setFormState(fields);
    });
    historyList.appendChild(button);
  });
}

function applyQueryToForm(query) {
  navigator.clipboard?.writeText(query).catch(() => {});
  queryOutput.textContent = query;
}

function buildQueryFromForm() {
  const data = new FormData(form);
  const parts = [];
  chipTray.innerHTML = "";

  const addPart = (label, value, formatter = (val) => val) => {
    if (!value) return;
    const formatted = formatter(value.trim());
    if (!formatted) return;
    parts.push(formatted);
    addChip(label, formatted);
  };

  addPart("Keywords", data.get("keywords"));
  addPart("Site", data.get("site"), (val) => `site:${val}`);
  addPart("Filetype", data.get("filetype"), (val) => `filetype:${val}`);
  addPart("InTitle", data.get("intitle"), (val) => `intitle:"${val}"`);
  addPart("InURL", data.get("inurl"), (val) => `inurl:${val}`);
  addPart("InText", data.get("intext"), (val) => `intext:"${val}"`);
  addPart("Exclude", data.get("exclude"));
  addPart("Cache", data.get("cache"), (val) => `cache:${val}`);
  addPart("Autocomplete", data.get("autocomplete"));

  const query = parts.join(" ").replace(/\s+/g, " ").trim() || "Your dork will appear here...";
  queryOutput.textContent = query;
  return query;
}

function addChip(label, value) {
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.textContent = `${label}: ${value}`;
  chipTray.appendChild(chip);
}

function openGoogleSearch(query) {
  if (!query || query === "Your dork will appear here...") return;
  const params = new URLSearchParams({ q: query });
  const time = form.time.value;
  const region = form.region.value;
  if (time) params.set("tbs", time);
  if (region) params.set("cr", region);
  window.open(`https://www.google.com/search?${params.toString()}`, "_blank");
}

function addToHistory(query, fields) {
  if (!query || query === "Your dork will appear here...") return;
  const entries = loadHistory();
  const filtered = entries.filter((item) => item.query !== query);
  const next = [{ query, fields }, ...filtered];
  saveHistory(next);
  renderHistory();
}

function attachFormListeners() {
  form.addEventListener("input", () => buildQueryFromForm());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    buildQueryFromForm();
  });
  intentSelect.addEventListener("change", handleIntentPreset);
  resetBtn.addEventListener("click", () => {
    form.reset();
    chipTray.innerHTML = "";
    queryOutput.textContent = "Your dork will appear here...";
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });
}

function handleIntentPreset() {
  const selected = intentSelect.value;
  if (!selected) return;
  const preset = intentPresets[selected];
  Object.entries(preset).forEach(([field, value]) => {
    const input = form.elements[field];
    if (input) input.value = value;
  });
  buildQueryFromForm();
}

function wireButtons() {
  copyBtn.addEventListener("click", async () => {
    const query = buildQueryFromForm();
    if (!query || query === "Your dork will appear here...") return;
    try {
      await navigator.clipboard.writeText(query);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy Query"), 1200);
    } catch (err) {
      console.error("Copy failed", err);
    }
  });

  googleBtn.addEventListener("click", () => {
    const query = buildQueryFromForm();
    if (!query || query === "Your dork will appear here...") return;
    openGoogleSearch(query);
    addToHistory(query, getFormState());
  });

  exportBtn.addEventListener("click", () => {
    const entries = loadHistory();
    const blob = new Blob(
      [entries.map((entry) => entry.query).join("\n")],
      { type: "text/plain" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "google-dork-history.txt";
    a.click();
    URL.revokeObjectURL(url);
  });
}

function renderPresets() {
  presetList.innerHTML = "";
  presetDorks.forEach((preset) => {
    const card = document.createElement("article");
    card.className = "dork-card";
    card.innerHTML = `<h3>${preset.title}</h3><p>${preset.description}</p>`;
    card.addEventListener("click", () => {
      setFormState(preset.fields);
      navigator.clipboard?.writeText(queryOutput.textContent).catch(() => {});
    });
    presetList.appendChild(card);
  });
}

function init() {
  renderPresets();
  renderHistory();
  attachFormListeners();
  wireButtons();
  buildQueryFromForm();
}

document.addEventListener("DOMContentLoaded", init);

