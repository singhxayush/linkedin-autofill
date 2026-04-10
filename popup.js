async function load() {
  const data = await chrome.storage.local.get(["fields", "settings"]);
  const settings = data.settings || {};
  const fields = data.fields || [];

  const setToggle = (id, val) => {
    const el = document.getElementById(id);
    if (val) el.classList.add("on");
    else el.classList.remove("on");
  };

  setToggle("toggleAutoFill", settings.autoFillEnabled !== false);
  setToggle("toggleRecord", settings.autoRecordEnabled !== false);
  setToggle("toggleHighlight", settings.highlightFilled !== false);
  setToggle("toggleAutoNavigate", settings.autoNavigateEnabled !== false);
  setToggle("toggleAutoSwitch", settings.autoSwitchToNextJob !== false);

  document.getElementById("fieldCount").textContent = fields.length;

  const makeSetting = (btnId, key) => {
    document.getElementById(btnId).addEventListener("click", async () => {
      const d = await chrome.storage.local.get("settings");
      const s = d.settings || {};
      s[key] = !s[key];
      await chrome.storage.local.set({settings: s});
      setToggle(btnId, s[key]);
      notifyContent();
    });
  };

  makeSetting("toggleAutoFill", "autoFillEnabled");
  makeSetting("toggleRecord", "autoRecordEnabled");
  makeSetting("toggleHighlight", "highlightFilled");
  makeSetting("toggleAutoNavigate", "autoNavigateEnabled");
  makeSetting("toggleAutoSwitch", "autoSwitchToNextJob");

  document.getElementById("fillNow").addEventListener("click", () => {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, {action: "triggerFill"});
    });
    window.close();
  });

  document.getElementById("openDashboard").addEventListener("click", () => {
    chrome.tabs.create({url: chrome.runtime.getURL("pages/dashboard.html")});
    window.close();
  });
}

function notifyContent() {
  chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, {action: "refreshFields"});
  });
}

// ─── Auto-sync settings when storage changes ────────────────────────────────
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.settings) {
    const settings = changes.settings.newValue || {};
    setToggle("toggleAutoFill", settings.autoFillEnabled !== false);
    setToggle("toggleRecord", settings.autoRecordEnabled !== false);
    setToggle("toggleHighlight", settings.highlightFilled !== false);
    setToggle("toggleAutoNavigate", settings.autoNavigateEnabled !== false);
    setToggle("toggleAutoSwitch", settings.autoSwitchToNextJob !== false);
  }
});

load();
