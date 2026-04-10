// Background service worker
chrome.runtime.onInstalled.addListener(async () => {
  // Initialize storage with defaults on first install
  const existing = await chrome.storage.local.get("fields");
  if (!existing.fields) {
    const {DEFAULT_FIELDS} = await import(chrome.runtime.getURL("defaults.js"));
    await chrome.storage.local.set({
      fields: DEFAULT_FIELDS,
      settings: {
        autoFillEnabled: true,
        autoRecordEnabled: true,
        highlightFilled: true,
        autoNavigateEnabled: false,
      },
      unknownFields: [],
    });
  }
});

// Open dashboard in new tab
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "openDashboard") {
    chrome.tabs.create({url: chrome.runtime.getURL("pages/dashboard.html")});
  }
  if (msg.action === "getFields") {
    chrome.storage.local
      .get("fields")
      .then((r) => sendResponse(r.fields || []));
    return true;
  }
  if (msg.action === "saveUnknownField") {
    chrome.storage.local.get("unknownFields").then((r) => {
      const unknowns = r.unknownFields || [];
      // Avoid duplicates
      const exists = unknowns.find(
        (u) => u.label.toLowerCase() === msg.field.label.toLowerCase(),
      );
      if (!exists) {
        unknowns.push({...msg.field, id: "unknown_" + Date.now()});
        chrome.storage.local.set({unknownFields: unknowns});
      }
    });
  }
});
