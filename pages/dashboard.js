// Dashboard JS
let fields = [];
let unknownFields = [];
let settings = {};
let editingId = null;
let activeFilter = "all";

// ── Init ──────────────────────────────────────────────────────────────────
async function init() {
  const data = await chrome.storage.local.get([
    "fields",
    "unknownFields",
    "settings",
  ]);

  // If first launch, seed defaults
  if (!data.fields) {
    fields = DEFAULT_FIELDS;
    await chrome.storage.local.set({
      fields,
      unknownFields: [],
      settings: {
        autoFillEnabled: true,
        autoRecordEnabled: true,
        highlightFilled: true,
        autoNavigateEnabled: true,
        autoSwitchToNextJob: false,
      },
    });
  } else {
    fields = data.fields;
  }

  unknownFields = data.unknownFields || [];
  settings = data.settings || {
    autoFillEnabled: true,
    autoRecordEnabled: true,
    highlightFilled: true,
    autoNavigateEnabled: true,
    autoSwitchToNextJob: false,
  };

  renderFields();
  renderUnknown();
  renderSettings();
  updateStats();
  updateUnknownBadge();
  bindEvents();
}

// ── Navigation ────────────────────────────────────────────────────────────
function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      document
        .querySelectorAll(".nav-item")
        .forEach((n) => n.classList.remove("active"));
      document
        .querySelectorAll(".section")
        .forEach((s) => s.classList.remove("active"));
      item.classList.add("active");
      document
        .getElementById("section-" + item.dataset.section)
        .classList.add("active");
    });
  });

  document.getElementById("fieldSearch").addEventListener("input", (e) => {
    renderFields(e.target.value);
  });

  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document
        .querySelectorAll(".filter-chip")
        .forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeFilter = chip.dataset.filter;
      renderFields(document.getElementById("fieldSearch").value);
    });
  });

  document
    .getElementById("addNewField")
    .addEventListener("click", () => openModal());
  document
    .getElementById("addFieldBottom")
    .addEventListener("click", () => openModal());
  document.getElementById("modalSave").addEventListener("click", saveModal);
  document.getElementById("modalCancel").addEventListener("click", closeModal);
  document.getElementById("modal").addEventListener("click", (e) => {
    if (e.target === document.getElementById("modal")) closeModal();
  });

  document
    .getElementById("clearAllUnknown")
    .addEventListener("click", async () => {
      if (!confirm("Clear all unknown fields?")) return;
      unknownFields = [];
      await chrome.storage.local.set({unknownFields});
      renderUnknown();
      updateUnknownBadge();
    });

  document.getElementById("triggerFill").addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: false,
      url: "*://www.linkedin.com/*",
    });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, {action: "triggerFill"});
      showToast("▶ Filling active LinkedIn tab...");
    } else {
      showToast("⚠ No LinkedIn tab found. Open a job application first.");
    }
  });

  // Settings toggles
  document.querySelectorAll(".toggle-setting").forEach((row) => {
    row.addEventListener("click", async () => {
      const key = row.dataset.key;
      settings[key] = !settings[key];
      await chrome.storage.local.set({settings});
      renderSettings();
      notifyContent();
    });
  });

  document.getElementById("exportBtn").addEventListener("click", exportProfile);
  document
    .getElementById("importBtn")
    .addEventListener("click", () =>
      document.getElementById("importFile").click(),
    );
  document
    .getElementById("importFile")
    .addEventListener("change", importProfile);
  document.getElementById("resetAll").addEventListener("click", resetAll);

  // ─── Auto-sync settings when changed from popup or other tabs ───────────
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.settings) {
      settings = changes.settings.newValue || settings;
      renderSettings();
    }
  });
}

// ── Render Fields ─────────────────────────────────────────────────────────
function renderFields(query = "") {
  const container = document.getElementById("fieldsContainer");
  let filtered = fields;

  if (query) {
    const q = query.toLowerCase();
    filtered = fields.filter(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        (f.value || "").toLowerCase().includes(q) ||
        f.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }

  if (activeFilter === "has-value") filtered = filtered.filter((f) => f.value);
  if (activeFilter === "no-value") filtered = filtered.filter((f) => !f.value);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div>No fields match your search.</div>`;
    return;
  }

  container.innerHTML = filtered.map((f) => fieldCardHTML(f)).join("");

  // Bind expand/collapse
  container.querySelectorAll(".field-header").forEach((header) => {
    header.addEventListener("click", () => {
      const card = header.closest(".field-card");
      card.classList.toggle("expanded");
    });
  });

  // Bind keyword remove
  container.querySelectorAll(".keyword-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const {fieldId, keyword} = btn.dataset;
      removeKeyword(fieldId, keyword);
    });
  });

  // Bind keyword add
  container.querySelectorAll(".keyword-add-row button").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const fieldId = btn.dataset.fieldId;
      const input = btn.previousElementSibling;
      if (input.value.trim()) addKeyword(fieldId, input.value.trim());
      input.value = "";
    });
  });
  container.querySelectorAll(".keyword-add-row input").forEach((input) => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.stopPropagation();
        const btn = input.nextElementSibling;
        if (input.value.trim())
          addKeyword(input.dataset.fieldId, input.value.trim());
        input.value = "";
      }
    });
  });

  // Bind value save
  container.querySelectorAll(".field-value-input").forEach((input) => {
    input.addEventListener("change", (e) => {
      const fieldId = input.dataset.fieldId;
      const f = fields.find((x) => x.id === fieldId);
      if (f) {
        f.value = input.value;
        saveFields();
        updateStats();
      }
    });
  });

  // Bind edit/delete
  container.querySelectorAll(".btn-edit-field").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openModal(btn.dataset.fieldId);
    });
  });
  container.querySelectorAll(".btn-del-field").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Delete this field?")) deleteField(btn.dataset.fieldId);
    });
  });
}

function fieldCardHTML(f) {
  const hasValue = f.value && f.value.trim();
  return `
    <div class="field-card ${hasValue ? "has-value" : "no-value"}" data-id="${f.id}">
      <div class="field-header">
        <div class="field-label">${escHtml(f.label)}</div>
        <span class="field-type-tag">${f.type || "text"}</span>
        ${
          hasValue
            ? `<div class="field-value-preview">${escHtml(f.value)}</div>`
            : `<div class="field-empty">not set</div>`
        }
        <span class="chevron">▼</span>
      </div>
      <div class="field-body">
        <label class="form-label">Value to Fill</label>
        <input type="text" class="field-input field-value-input" data-field-id="${f.id}" value="${escHtml(f.value || "")}" placeholder="${escHtml(f.placeholder || "")}">
        
        <label class="form-label">Match Keywords</label>
        <div class="keywords-container">
          ${f.keywords
            .map(
              (kw) => `
            <span class="keyword-tag">
              ${escHtml(kw)}
              <button class="keyword-remove" data-field-id="${f.id}" data-keyword="${escHtml(kw)}" title="Remove">×</button>
            </span>
          `,
            )
            .join("")}
        </div>
        <div class="keyword-add-row">
          <input type="text" placeholder="Add keyword..." data-field-id="${f.id}">
          <button data-field-id="${f.id}">+ Add</button>
        </div>

        <div class="action-row">
          <button class="btn-save btn-edit-field" data-field-id="${f.id}">✎ Edit</button>
          <button class="btn-del btn-del-field" data-field-id="${f.id}">🗑 Delete</button>
        </div>
      </div>
    </div>
  `;
}

// ── Render Unknown Fields ─────────────────────────────────────────────────
function renderUnknown() {
  const container = document.getElementById("unknownContainer");
  if (unknownFields.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🎉</div>No unknown fields recorded yet.<br>They'll appear when you fill a field the extension doesn't recognize.</div>`;
    return;
  }
  container.innerHTML = unknownFields
    .map(
      (u) => `
    <div class="unknown-card" data-id="${u.id}">
      <div class="unknown-label">${escHtml(u.label)}</div>
      <div class="unknown-value">${escHtml(u.value)}</div>
      <div class="unknown-time">Recorded ${new Date(u.recordedAt).toLocaleString()}</div>
      <div class="unknown-actions">
        <button class="btn-adopt" data-id="${u.id}">✓ Add as New Field</button>
        <button class="btn-adopt" style="background:var(--blue-dim);color:var(--blue);border-color:rgba(77,158,255,0.3);" data-id="${u.id}" data-merge="1">⊕ Merge into Existing</button>
        <button class="btn-dismiss" data-id="${u.id}">✕ Dismiss</button>
      </div>
    </div>
  `,
    )
    .join("");

  container.querySelectorAll(".btn-adopt:not([data-merge])").forEach((btn) => {
    btn.addEventListener("click", () => adoptUnknown(btn.dataset.id));
  });
  container.querySelectorAll(".btn-adopt[data-merge]").forEach((btn) => {
    btn.addEventListener("click", () => mergeUnknown(btn.dataset.id));
  });
  container.querySelectorAll(".btn-dismiss").forEach((btn) => {
    btn.addEventListener("click", () => dismissUnknown(btn.dataset.id));
  });
}

async function adoptUnknown(id) {
  const u = unknownFields.find((x) => x.id === id);
  if (!u) return;
  const newField = {
    id: "custom_" + Date.now(),
    label: u.label,
    value: u.value,
    type: u.inputType || "text",
    keywords: [u.label.toLowerCase()],
    placeholder: "",
  };
  fields.push(newField);
  unknownFields = unknownFields.filter((x) => x.id !== id);
  await saveFields();
  await chrome.storage.local.set({unknownFields});
  renderFields();
  renderUnknown();
  updateStats();
  updateUnknownBadge();
  showToast("✓ Field adopted! Opening editor...");
  setTimeout(() => {
    openModal(newField.id);
  }, 500);
}

async function mergeUnknown(id) {
  const u = unknownFields.find((x) => x.id === id);
  if (!u) return;
  const fieldOptions = fields.map((f, i) => `${i}: ${f.label}`).join("\n");
  const choice = prompt(
    `Choose field to merge into (enter number):\n${fieldOptions}`,
  );
  if (choice === null) return;
  const idx = parseInt(choice);
  if (isNaN(idx) || !fields[idx]) {
    alert("Invalid selection");
    return;
  }

  // Add label as keyword and set value
  if (!fields[idx].keywords.includes(u.label.toLowerCase())) {
    fields[idx].keywords.push(u.label.toLowerCase());
  }
  if (!fields[idx].value) fields[idx].value = u.value;

  unknownFields = unknownFields.filter((x) => x.id !== id);
  await saveFields();
  await chrome.storage.local.set({unknownFields});
  renderFields();
  renderUnknown();
  updateUnknownBadge();
  showToast(`✓ Merged into "${fields[idx].label}"`);
}

function dismissUnknown(id) {
  unknownFields = unknownFields.filter((x) => x.id !== id);
  chrome.storage.local.set({unknownFields});
  renderUnknown();
  updateUnknownBadge();
}

// ── Settings ──────────────────────────────────────────────────────────────
function renderSettings() {
  document.querySelectorAll(".toggle-setting").forEach((row) => {
    const toggle = row.querySelector(".setting-toggle");
    const key = row.dataset.key;
    const isOn = settings[key] !== false;
    toggle.style.cssText = `
      width:36px; height:18px; border-radius:9px; cursor:pointer; position:relative;
      background:${isOn ? "var(--green)" : "#333"};
      transition:background 0.2s;
    `;
    toggle.innerHTML = `<div style="
      position:absolute; width:14px; height:14px; background:white; border-radius:50%;
      top:2px; left:${isOn ? "20px" : "2px"}; transition:left 0.2s;
    "></div>`;
  });
}

// ── Field Operations ──────────────────────────────────────────────────────
async function removeKeyword(fieldId, keyword) {
  const f = fields.find((x) => x.id === fieldId);
  if (!f) return;
  f.keywords = f.keywords.filter((k) => k !== keyword);
  await saveFields();
  renderFields(document.getElementById("fieldSearch").value);
}

async function addKeyword(fieldId, keyword) {
  const f = fields.find((x) => x.id === fieldId);
  if (!f) return;
  if (!f.keywords.includes(keyword.toLowerCase())) {
    f.keywords.push(keyword.toLowerCase());
    await saveFields();
    renderFields(document.getElementById("fieldSearch").value);
    showToast(`+ Keyword added: "${keyword}"`);
  }
}

async function deleteField(fieldId) {
  fields = fields.filter((x) => x.id !== fieldId);
  await saveFields();
  renderFields();
  updateStats();
  showToast("🗑 Field deleted");
}

// ── Modal ─────────────────────────────────────────────────────────────────
function openModal(fieldId = null) {
  editingId = fieldId;
  const modal = document.getElementById("modal");

  if (fieldId) {
    const f = fields.find((x) => x.id === fieldId);
    if (!f) return;
    document.getElementById("modalTitle").textContent = "EDIT FIELD";
    document.getElementById("modalLabel").value = f.label;
    document.getElementById("modalValue").value = f.value || "";
    document.getElementById("modalType").value = f.type || "text";
    document.getElementById("modalKeywords").value = f.keywords.join("\n");
  } else {
    document.getElementById("modalTitle").textContent = "NEW FIELD";
    document.getElementById("modalLabel").value = "";
    document.getElementById("modalValue").value = "";
    document.getElementById("modalType").value = "text";
    document.getElementById("modalKeywords").value = "";
  }

  modal.style.display = "flex";
  document.getElementById("modalLabel").focus();
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
  editingId = null;
}

async function saveModal() {
  const label = document.getElementById("modalLabel").value.trim();
  const value = document.getElementById("modalValue").value.trim();
  const type = document.getElementById("modalType").value;
  const keywords = document
    .getElementById("modalKeywords")
    .value.split("\n")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (!label) {
    alert("Label is required");
    return;
  }

  if (editingId) {
    const f = fields.find((x) => x.id === editingId);
    if (f) {
      f.label = label;
      f.value = value;
      f.type = type;
      f.keywords = keywords;
    }
  } else {
    fields.push({
      id: "custom_" + Date.now(),
      label,
      value,
      type,
      keywords,
      placeholder: "",
    });
  }

  await saveFields();
  closeModal();
  renderFields();
  updateStats();
  showToast(editingId ? "✓ Field updated" : "✓ New field created");
}

// ── Stats ─────────────────────────────────────────────────────────────────
function updateStats() {
  document.getElementById("stat-total").textContent = fields.length;
  const filled = fields.filter((f) => f.value).length;
  document.getElementById("stat-filled").textContent = filled;
  document.getElementById("stat-empty").textContent = fields.length - filled;
}

function updateUnknownBadge() {
  const badge = document.getElementById("unknownBadge");
  if (unknownFields.length > 0) {
    badge.style.display = "";
    badge.textContent = unknownFields.length;
  } else {
    badge.style.display = "none";
  }
}

// ── Persist ───────────────────────────────────────────────────────────────
async function saveFields() {
  await chrome.storage.local.set({fields});
  notifyContent();
}

function notifyContent() {
  chrome.tabs.query({url: "*://www.linkedin.com/*"}, (tabs) => {
    tabs.forEach((tab) =>
      chrome.tabs
        .sendMessage(tab.id, {action: "refreshFields"})
        .catch(() => {}),
    );
  });
}

// ── Export/Import ─────────────────────────────────────────────────────────
function exportProfile() {
  const blob = new Blob([JSON.stringify({fields, settings}, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "autofill-pro-profile.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("⬇ Profile exported!");
}

async function importProfile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  try {
    const data = JSON.parse(text);
    if (data.fields) {
      fields = data.fields;
      if (data.settings) settings = data.settings;
      await chrome.storage.local.set({fields, settings});
      renderFields();
      renderSettings();
      updateStats();
      showToast("⬆ Profile imported successfully!");
    }
  } catch {
    alert("Invalid JSON file");
  }
  e.target.value = "";
}

async function resetAll() {
  if (
    !confirm(
      "Reset ALL fields and settings to defaults? This cannot be undone.",
    )
  )
    return;
  fields = DEFAULT_FIELDS;
  settings = {
    autoFillEnabled: true,
    autoRecordEnabled: true,
    highlightFilled: true,
    autoNavigateEnabled: false,
  };
  unknownFields = [];
  await chrome.storage.local.set({fields, settings, unknownFields});
  renderFields();
  renderSettings();
  renderUnknown();
  updateStats();
  updateUnknownBadge();
  showToast("↺ Reset to defaults");
}

// ── Toast ─────────────────────────────────────────────────────────────────
let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.style.display = "block";
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

// ── Utils ─────────────────────────────────────────────────────────────────
function escHtml(str) {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Boot ──────────────────────────────────────────────────────────────────
init();
