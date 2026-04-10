// LinkedIn AutoFill Pro - Content Script
// Runs on LinkedIn pages and handles form detection + filling

(function () {
  "use strict";

  let fields = [];
  let settings = {};
  let observer = null;

  // ─── Bootstrap ────────────────────────────────────────────────────────────
  async function init() {
    const data = await chrome.storage.local.get(["fields", "settings"]);
    fields = data.fields || [];
    settings = data.settings || {
      autoFillEnabled: true,
      autoRecordEnabled: true,
      highlightFilled: true,
      autoNavigateEnabled: true, // DEFAULT TO TRUE so buttons get pressed
      autoSwitchToNextJob: false,
    };

    console.log("[AutoFill] ✓ INITIALIZED", settings);
    injectStyles();
    observeEasyApplyModal(); // Only monitor modal open/close, not page DOM
    setupAutoRecord();
  }

  // ─── Easy Apply Modal Detection ────────────────────────────────────────────
  let isModalOpen = false;
  let easyApplyClicked = false;

  function observeEasyApplyModal() {
    // First: Hook into Easy Apply button clicks
    setupEasyApplyHooks();

    // Second: Monitor for modal opening via mutations
    observer = new MutationObserver(
      debounce(() => {
        detectAndHandleModal();
      }, 200),
    );
    observer.observe(document.body, {childList: true, subtree: true});

    // Also check periodically in case mutations aren't firing
    setInterval(detectAndHandleModal, 1000);
  }

  // ─── Auto-sync settings from popup/dashboard changes ────────────────────
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.settings) {
      settings = changes.settings.newValue || settings;
      console.log("[AutoFill] ℹ Settings updated from storage:", settings);
    }
  });

  function setupEasyApplyHooks() {
    // Find all Easy Apply buttons and add click listeners
    const easyApplyButtons = document.querySelectorAll(
      'button[aria-label*="Easy Apply"], [data-live-test-job-apply-button] button',
    );

    easyApplyButtons.forEach((btn) => {
      if (btn.dataset.autofillHooked) return; // Already hooked
      btn.dataset.autofillHooked = "true";

      btn.addEventListener("click", (e) => {
        console.log("[AutoFill] Easy Apply button clicked!");
        easyApplyClicked = true;
        isModalOpen = false; // Reset for fresh detection
      });
    });

    // Also hook new buttons that appear dynamically
    const buttonObserver = new MutationObserver(
      debounce(() => {
        setupEasyApplyHooks();
      }, 500),
    );
    buttonObserver.observe(document.body, {childList: true, subtree: true});
  }

  function detectAndHandleModal() {
    // Look for the modal in multiple ways
    const modal =
      document.querySelector(".jobs-easy-apply-modal") ||
      document.querySelector('[role="dialog"]') ||
      document.querySelector('[class*="modal"]');

    if (modal && !isModalOpen) {
      // Modal just opened
      isModalOpen = true;
      easyApplyClicked = false;
      console.log("[AutoFill] Modal detected - starting auto-fill");
      setTimeout(() => {
        scanAndFill();
      }, 300);
    } else if (!modal && isModalOpen) {
      // Modal just closed
      isModalOpen = false;
      console.log("[AutoFill] Modal closed");
      // Check if we should auto-apply to next job
      if (settings.autoSwitchToNextJob) {
        setTimeout(() => {
          autoApplyNextJob();
        }, 1000);
      }
    }
  }

  // ─── Main Scan ────────────────────────────────────────────────────────────
  function scanAndFill() {
    if (!settings.autoFillEnabled) {
      console.log("[AutoFill] ✗ Auto-fill disabled");
      return;
    }

    // Only scan inside the Easy Apply modal when it's open
    const modal = document.querySelector(
      '.jobs-easy-apply-modal, [role="dialog"][aria-label*="Apply"], [class*="easy-apply"]',
    );

    if (!modal) {
      console.log("[AutoFill] ✗ No modal detected");
      return;
    }

    console.log("[AutoFill] ✓ Modal found, scanning for fields...");

    // Find form containers inside the modal
    const containers = modal.querySelectorAll('form, [role="form"]');

    let fieldsFilled = 0;
    if (containers.length === 0) {
      // Try to fill direct inputs in modal if no form containers
      console.log("[AutoFill] No form containers, scanning modal directly");
      fieldsFilled += fillInputs(modal);
      fieldsFilled += fillRadios(modal);
      fieldsFilled += fillSelects(modal);
      fieldsFilled += fillTextareas(modal);
    } else {
      console.log(`[AutoFill] Found ${containers.length} form container(s)`);
      containers.forEach((container, idx) => {
        console.log(`[AutoFill] Scanning form ${idx + 1}`);
        fieldsFilled += fillInputs(container);
        fieldsFilled += fillRadios(container);
        fieldsFilled += fillSelects(container);
        fieldsFilled += fillTextareas(container);
      });
    }

    console.log(`[AutoFill] ✓ Filled ${fieldsFilled} field(s)`);

    // After filling, try to auto-navigate if enabled
    if (settings.autoNavigateEnabled) {
      console.log(
        "[AutoFill] ✓ Auto-navigate enabled, attempting to press Next/Submit...",
      );
      setTimeout(() => {
        attemptAutoNavigate();
      }, 500); // Give UI time to update
    } else {
      console.log("[AutoFill] ✗ Auto-navigate disabled");
    }
  }

  // ─── Fill Text/Number Inputs ───────────────────────────────────────────────
  function fillInputs(container) {
    const inputs = container.querySelectorAll(
      'input[type="text"], input[type="number"], input[type="email"], input[type="tel"], input:not([type])',
    );

    let count = 0;
    inputs.forEach((input) => {
      if (input.value && input.value.trim()) return; // already filled
      if (input.dataset.autofillProcessed) return;

      const label = getLabelFor(input);
      if (!label) return;

      const match = findFieldMatch(label);
      if (match && match.value) {
        fillInput(input, match.value, match);
        count++;
      } else if (match === null && settings.autoRecordEnabled) {
        // Unknown field - flag it
        flagUnknownField(input, label);
      }
    });
    return count;
  }

  // ─── Fill Radio Inputs ───────────────────────────────────────────────────
  function fillRadios(container) {
    const radios = container.querySelectorAll('input[type="radio"]');
    const processedGroups = new Set();
    let count = 0;

    radios.forEach((radio) => {
      const radioName = radio.getAttribute("name");
      if (!radioName || processedGroups.has(radioName)) return;
      processedGroups.add(radioName);

      const label = getLabelFor(radio);
      if (!label) return;

      const match = findFieldMatch(label);
      if (match && match.value) {
        // Try to find radio option matching the value
        const targetRadio = document.querySelector(
          `input[type="radio"][name="${radioName}"][value="${match.value}"]`,
        );
        if (targetRadio && !targetRadio.checked) {
          targetRadio.checked = true;
          targetRadio.dispatchEvent(new Event("change", {bubbles: true}));
          targetRadio.dataset.autofillProcessed = "1";
          if (settings.highlightFilled) {
            targetRadio.classList.add("autofill-pro-filled");
            showFillBadge(targetRadio, match.label);
          }
          count++;
        }
      } else if (match === null && settings.autoRecordEnabled) {
        flagUnknownField(radio, label);
      }
    });
    return count;
  }

  // ─── Fill Select/Dropdowns ─────────────────────────────────────────────────
  function fillSelects(container) {
    let count = 0;
    // Native selects
    const selects = container.querySelectorAll("select");
    selects.forEach((select) => {
      if (select.value && select.value !== "") return;
      if (select.dataset.autofillProcessed) return;

      const label = getLabelFor(select);
      console.log("[AutoFill] Found select with label:", label);

      if (!label) return;

      let match = findFieldMatch(label);

      // Special handling for experience fields
      if (!match) {
        if (
          label.toLowerCase().includes("year") &&
          label.toLowerCase().includes("experience")
        ) {
          match = fields.find(
            (f) => f.id === "years_experience" || f.id === "years_exp",
          );
          console.log(
            "[AutoFill] Matched as years_experience:",
            match ? "✓" : "✗",
          );
        } else if (
          label.toLowerCase().includes("month") &&
          label.toLowerCase().includes("experience")
        ) {
          match = fields.find(
            (f) => f.id === "months_experience" || f.id === "months_exp",
          );
          console.log(
            "[AutoFill] Matched as months_experience:",
            match ? "✓" : "✗",
          );
        }
      }

      if (match && match.value) {
        console.log("[AutoFill] Filling select with value:", match.value);
        fillSelect(select, match.value, match);
        count++;
      } else if (match && !match.value) {
        console.log(
          "[AutoFill] ⚠ Field matched but has no value set:",
          match.id,
        );
      }
    });

    // LinkedIn custom dropdowns (artdeco-select / combobox)
    const customSelects = container.querySelectorAll(
      '[role="combobox"], .artdeco-select__trigger, select.artdeco-select__native',
    );
    customSelects.forEach((el) => {
      if (el.dataset.autofillProcessed) return;
      const label = getLabelFor(el);
      if (!label) return;
      let match = findFieldMatch(label);

      // Special handling for experience fields
      if (!match) {
        if (
          label.toLowerCase().includes("year") &&
          label.toLowerCase().includes("experience")
        ) {
          match = fields.find(
            (f) => f.id === "years_experience" || f.id === "years_exp",
          );
        } else if (
          label.toLowerCase().includes("month") &&
          label.toLowerCase().includes("experience")
        ) {
          match = fields.find(
            (f) => f.id === "months_experience" || f.id === "months_exp",
          );
        }
      }

      if (match && match.value) {
        handleCustomSelect(el, match.value, match);
        count++;
      }
    });
    return count;
  }

  // ─── Fill Textareas ────────────────────────────────────────────────────────
  function fillTextareas(container) {
    let count = 0;
    const textareas = container.querySelectorAll("textarea");
    textareas.forEach((textarea) => {
      if (textarea.value && textarea.value.trim()) return;
      if (textarea.dataset.autofillProcessed) return;

      const label = getLabelFor(textarea);
      if (!label) return;

      const match = findFieldMatch(label);
      if (match && match.value) {
        fillInput(textarea, match.value, match);
        count++;
      }
    });
    return count;
  }

  // ─── Label Extraction ─────────────────────────────────────────────────────
  function getLabelFor(el) {
    // 1. aria-label
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label");

    // 2. Associated <label>
    const id = el.id || el.getAttribute("for");
    if (id) {
      const label = document.querySelector(`label[for="${id}"]`);
      if (label) return label.textContent.trim();
    }

    // 3. Closest label ancestor
    const ancestorLabel = el.closest("label");
    if (ancestorLabel) return ancestorLabel.textContent.trim();

    // 4. Previous sibling label
    const prevLabel = el.parentElement?.querySelector("label");
    if (prevLabel) return prevLabel.textContent.trim();

    // 5. Placeholder
    if (el.placeholder) return el.placeholder;

    // 6. Look at parent container for legend/heading
    const fieldset = el.closest("fieldset");
    if (fieldset) {
      const legend = fieldset.querySelector("legend");
      if (legend) return legend.textContent.trim();
    }

    // 7. Walk up to find nearby text
    let parent = el.parentElement;
    for (let i = 0; i < 4; i++) {
      if (!parent) break;
      const text = getDirectText(parent);
      if (text && text.length > 3) return text;
      parent = parent.parentElement;
    }

    return null;
  }

  function getDirectText(el) {
    let text = "";
    el.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent.trim() + " ";
      }
    });
    return text.trim();
  }

  // ─── Pattern Matching ─────────────────────────────────────────────────────
  function findFieldMatch(labelText) {
    if (!labelText) return null;
    const normalized = labelText
      .toLowerCase()
      .replace(/[*\(\)]/g, "")
      .trim();

    let bestMatch = null;
    let bestScore = 0;

    for (const field of fields) {
      for (const keyword of field.keywords) {
        const kw = keyword.toLowerCase();
        let score = 0;

        if (normalized === kw) score = 100;
        else if (normalized.includes(kw)) score = 70 + kw.length;
        else if (kw.includes(normalized)) score = 50;
        else {
          // Word overlap scoring
          const labelWords = normalized.split(/\s+/);
          const kwWords = kw.split(/\s+/);
          const overlap = labelWords.filter((w) => kwWords.includes(w)).length;
          if (overlap > 0)
            score =
              (overlap / Math.max(labelWords.length, kwWords.length)) * 40;
        }

        if (score > bestScore) {
          bestScore = score;
          bestMatch = field;
        }
      }
    }

    // Only consider a match if score is high enough (50+)
    if (bestScore >= 50) return bestMatch;
    return null; // no match - treat as unknown field
  }

  // ─── Fill Actions ─────────────────────────────────────────────────────────
  function fillInput(input, value, field) {
    input.dataset.autofillProcessed = "1";

    // Simulate real user input for React/Vue controlled inputs
    const nativeInputValueSetter =
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )?.set ||
      Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value",
      )?.set;

    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(input, value);
    } else {
      input.value = value;
    }

    input.dispatchEvent(new Event("input", {bubbles: true}));
    input.dispatchEvent(new Event("change", {bubbles: true}));
    input.dispatchEvent(new Event("blur", {bubbles: true}));

    if (settings.highlightFilled) {
      input.classList.add("autofill-pro-filled");
      showFillBadge(input, field.label);
    }
  }

  function fillSelect(select, value, field) {
    select.dataset.autofillProcessed = "1";
    const options = Array.from(select.options);

    // Try exact match first
    let matched = options.find(
      (o) =>
        o.value.toLowerCase() === value.toLowerCase() ||
        o.text.toLowerCase() === value.toLowerCase(),
    );

    // Try contains
    if (!matched) {
      matched = options.find(
        (o) =>
          o.text.toLowerCase().includes(value.toLowerCase()) ||
          o.value.toLowerCase().includes(value.toLowerCase()),
      );
    }

    // Try numeric match (e.g. value "3" matches "3 years", "3-5 years")
    if (!matched && !isNaN(value)) {
      matched = options.find((o) => o.text.match(new RegExp(`\\b${value}\\b`)));
    }

    if (matched) {
      select.value = matched.value;
      select.dispatchEvent(new Event("change", {bubbles: true}));
      if (settings.highlightFilled) {
        select.classList.add("autofill-pro-filled");
        showFillBadge(select, field.label);
      }
    }
  }

  function handleCustomSelect(el, value, field) {
    el.dataset.autofillProcessed = "1";
    // For LinkedIn's custom selects, try to find and click the right option
    el.click();
    setTimeout(() => {
      const listbox = document.querySelector('[role="listbox"]:not([hidden])');
      if (!listbox) return;
      const options = listbox.querySelectorAll('[role="option"]');
      let matched = null;

      options.forEach((opt) => {
        const text = opt.textContent.trim().toLowerCase();
        if (text === value.toLowerCase()) matched = opt;
        else if (text.includes(value.toLowerCase())) matched = opt;
        else if (!isNaN(value) && text.match(new RegExp(`\\b${value}\\b`)))
          matched = opt;
      });

      if (matched) {
        matched.click();
        if (settings.highlightFilled) showFillBadge(el, field.label);
      } else {
        // Close dropdown if no match
        document.body.click();
      }
    }, 200);
  }

  // ─── Unknown Field Recording ───────────────────────────────────────────────
  function flagUnknownField(input, label) {
    if (input.dataset.autofillUnknown) return;
    input.dataset.autofillUnknown = "1";

    // Mark field as unknown (show red indicator)
    input.classList.add("autofill-pro-unknown");
    showSystemBadge("❓ Unknown Field", `Label: ${label}`);

    // Save empty pattern to storage for user to configure later
    const cleanLabel = label.replace(/[*()]/g, "").trim();
    const fieldType =
      input.type === "number"
        ? "number"
        : input.type === "email"
          ? "email"
          : input.type === "tel"
            ? "tel"
            : "text";

    const newField = {
      id: "unknown_" + Date.now(),
      label: cleanLabel,
      value: "", // Empty - user must configure
      type: fieldType,
      keywords: [
        cleanLabel.toLowerCase(),
        cleanLabel.toLowerCase().replace(/\s+/g, "_"),
        label.toLowerCase(),
      ],
      placeholder: "[Configure in dashboard]",
      isCustom: true,
      isUnknown: true, // Mark as unknown/unconfigured
      addedAt: new Date().toISOString(),
    };

    chrome.storage.local.get("fields", (data) => {
      const existingFields = data.fields || [];
      // Don't add duplicate unknowns
      const isDuplicate = existingFields.some(
        (f) => f.isUnknown && f.label === cleanLabel,
      );
      if (!isDuplicate) {
        const updatedFields = [...existingFields, newField];
        chrome.storage.local.set({fields: updatedFields});
        fields = updatedFields;
        console.log("[AutoFill] Unknown field saved:", cleanLabel);
      }
    });
  }

  // ─── Auto-Record on Fill ──────────────────────────────────────────────────
  function setupAutoRecord() {
    if (!settings.autoRecordEnabled) return;

    document.addEventListener("change", (e) => {
      const el = e.target;
      if (!el.matches("input, select, textarea")) return;
      if (el.dataset.autofillProcessed) return; // we filled this

      const label = getLabelFor(el);
      if (!label) return;

      const match = findFieldMatch(label);
      if (match && el.value) {
        // Update existing field value
        chrome.storage.local.get("fields").then((r) => {
          const updatedFields = r.fields.map((f) => {
            if (f.id === match.id && !f.value) {
              return {...f, value: el.value};
            }
            return f;
          });
          chrome.storage.local.set({fields: updatedFields});
          fields = updatedFields;
        });
      }
    });
  }

  // ─── Setup Auto-Navigation ────────────────────────────────────────────────
  // Auto-navigation is now controlled directly via settings.autoNavigateEnabled

  function findNextButton() {
    // Get the modal first
    const modal =
      document.querySelector(".jobs-easy-apply-modal") ||
      document.querySelector('[role="dialog"]');
    if (!modal) return null;

    // Search within modal only
    const patterns = [
      {selector: "button", text: /^\s*(next|continue)\s*$/i},
      {selector: '[role="button"]', text: /^\s*(next|continue)\s*$/i},
      {selector: 'button[aria-label*="Next"]', text: null},
      {selector: 'button[aria-label*="next"]', text: null},
      {selector: ".artdeco-button--primary", text: /^\s*(next|continue)\s*$/i},
      {selector: "button:not(:disabled)", text: /^\s*(next|continue)\s*$/i},
    ];

    for (const pattern of patterns) {
      const elements = modal.querySelectorAll(pattern.selector);
      for (const el of elements) {
        // Skip hidden elements
        if (el.offsetParent === null) continue;
        if (el.style.display === "none") continue;

        if (pattern.text) {
          const text = el.textContent.trim();
          if (pattern.text.test(text)) {
            console.log("[AutoFill] Found Next button:", text);
            return el;
          }
        } else {
          const text = el.textContent.toLowerCase().trim();
          if (text.includes("next") || text.includes("continue")) {
            console.log("[AutoFill] Found Next button:", el.textContent.trim());
            return el;
          }
        }
      }
    }
    console.log("[AutoFill] Next button not found");
    return null;
  }

  function findSubmitButton() {
    // Get the modal first
    const modal =
      document.querySelector(".jobs-easy-apply-modal") ||
      document.querySelector('[role="dialog"]');
    if (!modal) return null;

    // Search within modal only
    const patterns = [
      {selector: "button", text: /^\s*(submit|apply|send)\s*$/i},
      {selector: '[role="button"]', text: /^\s*(submit|apply|send)\s*$/i},
      {selector: 'button[aria-label*="Submit"]', text: null},
      {selector: 'button[aria-label*="Apply"]', text: null},
      {selector: 'button[type="submit"]', text: null},
      {
        selector: ".artdeco-button--primary",
        text: /^\s*(submit|apply|send)\s*$/i,
      },
      {selector: "button:not(:disabled)", text: /^\s*(submit|apply|send)\s*$/i},
    ];

    for (const pattern of patterns) {
      const elements = modal.querySelectorAll(pattern.selector);
      for (const el of elements) {
        if (el.disabled) continue;
        // Skip hidden elements
        if (el.offsetParent === null) continue;
        if (el.style.display === "none") continue;

        if (pattern.text) {
          const text = el.textContent.trim();
          if (pattern.text.test(text)) {
            console.log("[AutoFill] Found Submit button:", text);
            return el;
          }
        } else {
          const text = el.textContent.toLowerCase().trim();
          if (
            text.includes("submit") ||
            text.includes("apply") ||
            text.includes("send")
          ) {
            console.log(
              "[AutoFill] Found Submit button:",
              el.textContent.trim(),
            );
            return el;
          }
        }
      }
    }
    console.log("[AutoFill] Submit button not found");
    return null;
  }

  function checkIfPageFilled() {
    // Get the modal
    const modal =
      document.querySelector(".jobs-easy-apply-modal") ||
      document.querySelector('[role="dialog"]');
    if (!modal) return false;

    // Detect if all visible required fields have values
    const inputs = modal.querySelectorAll(
      'input[type="text"]:not([style*="display: none"]), input[type="email"], input[type="tel"], input[type="number"], select:not([style*="display: none"]), textarea:not([style*="display: none"])',
    );
    let totalFields = 0;
    let filledFields = 0;

    inputs.forEach((input) => {
      if (input.offsetParent !== null) {
        // visible check
        const isRequired =
          input.hasAttribute("required") ||
          input
            .closest('[role="dialog"]')
            ?.querySelector('[role="alert"]')
            ?.textContent.includes("required");
        if (isRequired || input.getAttribute("aria-required") === "true") {
          totalFields++;
          if (input.value && input.value.trim()) filledFields++;
        }
      }
    });

    const isFilled =
      totalFields === 0 ||
      (totalFields > 0 && filledFields / totalFields > 0.7);
    console.log(
      `[AutoFill] Page fill check: ${filledFields}/${totalFields} fields filled (${isFilled ? "READY" : "NOT READY"})`,
    );
    return isFilled;
  }

  function attemptAutoNavigate() {
    if (!settings.autoNavigateEnabled) {
      console.log("[AutoFill] ✗ Auto-navigate is DISABLED in settings");
      return;
    }

    console.log("[AutoFill] ⏳ Starting navigation sequence (max 10 attempts)");

    // Try with retry logic - buttons sometimes take time to appear
    let attempts = 0;
    const maxAttempts = 10;
    const retryInterval = 800; // ms between retries

    function tryNavigate() {
      attempts++;
      console.log(`\n[AutoFill] 🔄 ATTEMPT ${attempts}/${maxAttempts}`);

      // First check: is modal still open?
      const modal = document.querySelector(
        '.jobs-easy-apply-modal, [role="dialog"]',
      );
      if (!modal) {
        console.log(
          "[AutoFill] ✗ Modal not found - application may be complete!",
        );
        return;
      }
      console.log("[AutoFill] ✓ Modal is open");

      // Second check: how many fields can we find?
      const allInputs = modal.querySelectorAll(
        'input, select, textarea:not([style*="display: none"])',
      );
      console.log(`[AutoFill] Found ${allInputs.length} total fields in modal`);

      // Third check: which are visible and required?
      const visibleInputs = Array.from(allInputs).filter(
        (el) => el.offsetParent !== null,
      );
      console.log(`[AutoFill] ${visibleInputs.length} fields are visible`);

      const filledInputs = visibleInputs.filter((el) => {
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          return el.value && el.value.trim();
        }
        if (el.tagName === "SELECT") {
          return el.value;
        }
        return false;
      });
      console.log(
        `[AutoFill] ${filledInputs.length}/${visibleInputs.length} visible fields are filled`,
      );

      // Fourth check: Try to find buttonss
      const nextBtn = findNextButton();
      const submitBtn = findSubmitButton();

      console.log(`[AutoFill] Next button found: ${!!nextBtn}`);
      console.log(`[AutoFill] Submit button found: ${!!submitBtn}`);

      if (nextBtn && nextBtn.offsetParent !== null) {
        try {
          console.log("[AutoFill] 👆 CLICKING NEXT BUTTON");
          nextBtn.scrollIntoView({behavior: "smooth", block: "center"});
          setTimeout(() => {
            nextBtn.click();
            console.log("[AutoFill] ✅ Next button clicked!");
            showSystemBadge("🔄 NEXT", "Moving to next step");

            // After clicking Next, wait for new form to load and re-scan
            setTimeout(() => {
              console.log("[AutoFill] 🔄 Re-scanning after Next click...");
              scanAndFill(); // Recursively fill the next page
            }, 800);
          }, 300);
          return;
        } catch (e) {
          console.error("[AutoFill] ✗ Error clicking Next:", e);
        }
      }

      if (submitBtn && submitBtn.offsetParent !== null) {
        try {
          console.log("[AutoFill] 👆 CLICKING SUBMIT BUTTON");
          submitBtn.scrollIntoView({behavior: "smooth", block: "center"});
          setTimeout(() => {
            submitBtn.click();
            console.log("[AutoFill] ✅ Submit button clicked!");
            showSystemBadge("✅ SUBMITTED", "Application sent!");
          }, 300);
          return;
        } catch (e) {
          console.error("[AutoFill] ✗ Error clicking Submit:", e);
        }
      }

      // No buttons found, check if page is filled
      const isFilled = checkIfPageFilled();
      console.log(
        `[AutoFill] Page fill status: ${isFilled ? "FILLED ✅" : "NOT FILLED ✗"}`,
      );

      // Retry if we haven't maxed out
      if (attempts < maxAttempts) {
        console.log(`[AutoFill] 💤 Waiting ${retryInterval}ms before retry...`);
        setTimeout(tryNavigate, retryInterval);
      } else {
        console.log("[AutoFill] ⚠️  MAX ATTEMPTS REACHED - Giving up");
        console.log(
          "[AutoFill] DEBUG: Check console above to see what went wrong",
        );
      }
    }

    // Start immediately
    tryNavigate();
  }

  // ─── Auto-Apply Next Job ──────────────────────────────────────────────────
  function autoApplyNextJob() {
    console.log("[AutoFill] Looking for next job to auto-apply...");

    // Find all job cards on the page
    const jobCards = Array.from(
      document.querySelectorAll(
        '[data-job-id], [class*="job-card"], [class*="job-result"], [aria-label*="job"]',
      ),
    ).filter((card) => card.offsetParent !== null); // visible only

    if (jobCards.length === 0) {
      console.log("[AutoFill] No job cards found");
      return;
    }

    // Find the currently active or last clicked job
    let nextJobCard = null;
    for (let i = 0; i < jobCards.length; i++) {
      const card = jobCards[i];
      // Look for already applied jobs to find next unapplied
      const applyBtn = card.querySelector(
        'button[aria-label*="Easy Apply"], button[aria-label*="Apply"]',
      );
      if (applyBtn && applyBtn.textContent.includes("Easy Apply")) {
        nextJobCard = card;
        break;
      }
    }

    if (nextJobCard) {
      const easyApplyBtn = nextJobCard.querySelector(
        'button[aria-label*="Easy Apply"], button[aria-label*="Apply"]',
      );
      if (easyApplyBtn) {
        console.log("[AutoFill] Found next job with Easy Apply button");
        easyApplyBtn.scrollIntoView({behavior: "smooth", block: "center"});
        setTimeout(() => {
          try {
            console.log("[AutoFill] Clicking Easy Apply for next job");
            easyApplyBtn.click();
            showSystemBadge("→ Next Job", "Auto-applying to next position...");
          } catch (e) {
            console.error("[AutoFill] Failed to click Easy Apply:", e);
          }
        }, 300);
        return;
      }
    }

    console.log("[AutoFill] No unapplied jobs found");
  }

  // ─── UI Helpers ───────────────────────────────────────────────────────────
  function showFillBadge(el, fieldLabel) {
    const badge = document.createElement("span");
    badge.className = "autofill-pro-badge";
    badge.textContent = "✓ AutoFilled";
    badge.title = `Filled: ${fieldLabel}`;
    el.parentElement?.appendChild(badge);
    setTimeout(() => badge.remove(), 3000);
  }

  function showRecordBadge(el) {
    const badge = document.createElement("span");
    badge.className = "autofill-pro-badge autofill-pro-badge--record";
    badge.textContent = "⬤ Recorded";
    el.parentElement?.appendChild(badge);
    setTimeout(() => badge.remove(), 3000);
  }

  function showSystemBadge(icon, message) {
    const badge = document.createElement("div");
    badge.className = "autofill-pro-system-badge";
    badge.innerHTML = `<span class="badge-icon">${icon}</span><span class="badge-text">${message}</span>`;
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 4000);
  }

  // ─── Unknown Field Capture Modal ──────────────────────────────────────────
  function showUnknownFieldModal(input, label) {
    const fieldType = input.type || "text";
    const wrapper =
      document.querySelector(".autofill-pro-modal-wrapper") ||
      createModalWrapper();

    // Create modal content
    const modal = document.createElement("div");
    modal.className = "autofill-pro-capture-modal";
    modal.innerHTML = `
      <div class="modal-overlay"></div>
      <div class="modal-content">
        <div class="modal-header">
          <span class="modal-icon">🎯</span>
          <h3>Unknown Field Detected!</h3>
          <button class="modal-close">✕</button>
        </div>
        <div class="modal-body">
          <p class="modal-subtitle">New field pattern found</p>
          <div class="field-info">
            <label>Field Label:</label>
            <div class="field-label-box">${escapeHtml(label)}</div>
          </div>
          <div class="field-info">
            <label>Input Type:</label>
            <div class="field-type-box">${fieldType}</div>
          </div>
          <div class="field-recording">
            <label>Manually fill the field and click done:</label>
            <input type="text" class="capture-value-input" placeholder="Value will auto-capture..." readonly>
          </div>
          <div class="action-buttons">
            <button class="btn-done">✓ Done - Save Pattern</button>
            <button class="btn-skip">Skip This Field</button>
          </div>
        </div>
      </div>
    `;

    wrapper.appendChild(modal);

    // Auto-capture user input
    const captureInput = modal.querySelector(".capture-value-input");
    const valueChangeListener = () => {
      if (input.value && input.value.trim()) {
        captureInput.value = input.value.trim();
      }
    };
    input.addEventListener("input", valueChangeListener);
    input.addEventListener("change", valueChangeListener);

    // Handlers
    modal
      .querySelector(".modal-close")
      .addEventListener("click", () =>
        closeUnknownModal(modal, input, valueChangeListener),
      );
    modal
      .querySelector(".btn-skip")
      .addEventListener("click", () =>
        closeUnknownModal(modal, input, valueChangeListener),
      );
    modal.querySelector(".btn-done").addEventListener("click", async () => {
      const value = input.value.trim();
      if (!value) {
        alert("Please fill the field first");
        return;
      }

      // Save as new field pattern
      const newField = {
        id: "custom_" + Date.now(),
        label: label.replace(/[*\(\)]/g, "").trim(),
        value: value,
        type:
          fieldType === "number"
            ? "number"
            : fieldType === "email"
              ? "email"
              : "text",
        keywords: [
          label.toLowerCase(),
          label.toLowerCase().replace(/\s+/g, "_"),
        ],
        placeholder: `e.g. ${value}`,
        isCustom: true,
        addedAt: new Date().toISOString(),
      };

      await chrome.storage.local.get("fields").then((data) => {
        const updatedFields = [...(data.fields || []), newField];
        chrome.storage.local.set({fields: updatedFields});
        fields = updatedFields;
      });

      showSystemBadge("✓ Pattern", `Saved: ${label}`);
      closeUnknownModal(modal, input, valueChangeListener);
    });
  }

  function closeUnknownModal(modal, input, listener) {
    input.removeEventListener("input", listener);
    input.removeEventListener("change", listener);
    modal.remove();
  }

  function createModalWrapper() {
    const wrapper = document.createElement("div");
    wrapper.className = "autofill-pro-modal-wrapper";
    document.body.appendChild(wrapper);
    return wrapper;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // ─── Styles ───────────────────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById("autofill-pro-styles")) return;
    const style = document.createElement("style");
    style.id = "autofill-pro-styles";
    style.textContent = `
      .autofill-pro-filled {
        background: linear-gradient(135deg, rgba(0,200,120,0.08) 0%, rgba(0,200,120,0.04) 100%) !important;
        border-color: rgba(0,200,120,0.5) !important;
        box-shadow: 0 0 0 2px rgba(0,200,120,0.15) !important;
        transition: all 0.3s ease !important;
      }
      .autofill-pro-unknown {
        border-color: rgba(255,0,0,0.6) !important;
        box-shadow: 0 0 0 2px rgba(255,0,0,0.15) !important;
        background: linear-gradient(135deg, rgba(255,0,0,0.05) 0%, rgba(255,0,0,0.02) 100%) !important;
      }
      .autofill-pro-badge {
        position: absolute;
        top: -8px;
        right: 8px;
        background: #00c878;
        color: white;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 10px;
        z-index: 99999;
        pointer-events: none;
        font-family: monospace;
        letter-spacing: 0.5px;
        animation: autofillFadeIn 0.2s ease;
      }
      .autofill-pro-badge--record {
        background: #ff9f00;
      }

      /* System Badge */
      .autofill-pro-system-badge {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #1a1a2e;
        border: 1px solid #00c878;
        border-radius: 6px;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #e8e8f0;
        font-family: monospace;
        font-size: 12px;
        z-index: 999999;
        box-shadow: 0 4px 12px rgba(0, 200, 120, 0.2);
        animation: systemBadgeFadeIn 0.3s ease;
      }
      .badge-icon {
        font-size: 14px;
      }
      .badge-text {
        font-weight: 500;
      }

      /* Modal Wrapper & Content */
      .autofill-pro-modal-wrapper {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 999998;
      }
      .autofill-pro-capture-modal {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 999998;
      }
      .modal-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(4px);
      }
      .modal-content {
        position: relative;
        background: #1a1a2e;
        border: 1px solid #2a2a45;
        border-radius: 12px;
        width: 90%;
        max-width: 420px;
        box-shadow: 0 8px 32px rgba(0, 200, 120, 0.15);
        animation: modalSlideIn 0.3s ease;
      }
      .modal-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 18px;
        border-bottom: 1px solid #2a2a45;
        position: relative;
      }
      .modal-icon {
        font-size: 20px;
      }
      .modal-header h3 {
        margin: 0;
        color: #00c878;
        font-size: 16px;
        font-weight: 600;
      }
      .modal-close {
        position: absolute;
        right: 12px;
        top: 12px;
        background: none;
        border: none;
        color: #8888aa;
        font-size: 18px;
        cursor: pointer;
        padding: 4px 8px;
        transition: color 0.2s;
      }
      .modal-close:hover {
        color: #d8d8f0;
      }
      .modal-body {
        padding: 18px;
      }
      .modal-subtitle {
        margin: 0 0 16px;
        color: #8888aa;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .field-info {
        margin-bottom: 14px;
      }
      .field-info label {
        display: block;
        color: #b8b8d0;
        font-size: 11px;
        font-weight: 600;
        margin-bottom: 4px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .field-label-box, .field-type-box {
        background: #0d0d1a;
        border: 1px solid #2a2a45;
        border-radius: 6px;
        padding: 8px 12px;
        color: #d8d8f0;
        font-family: monospace;
        font-size: 12px;
      }
      .field-recording {
        margin: 16px 0;
      }
      .capture-value-input {
        width: 100%;
        background: #0d0d1a;
        border: 1px solid #2a2a45;
        border-radius: 6px;
        padding: 8px 12px;
        color: #00c878;
        font-family: monospace;
        font-size: 12px;
        margin-top: 4px;
        box-sizing: border-box;
      }
      .capture-value-input::placeholder {
        color: #4a4a6a;
      }
      .action-buttons {
        display: flex;
        gap: 10px;
        margin-top: 18px;
      }
      .btn-done, .btn-skip {
        flex: 1;
        padding: 10px 14px;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        font-family: monospace;
      }
      .btn-done {
        background: #00c878;
        color: #000;
      }
      .btn-done:hover {
        background: #00d889;
        box-shadow: 0 0 12px rgba(0, 200, 120, 0.3);
      }
      .btn-skip {
        background: #2a2a45;
        color: #8888aa;
      }
      .btn-skip:hover {
        background: #353550;
        color: #b8b8d0;
      }

      @keyframes autofillFadeIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes systemBadgeFadeIn {
        from { opacity: 0; transform: translateX(20px); }
        to { opacity: 1; transform: translateX(0); }
      }
      @keyframes modalSlideIn {
        from { opacity: 0; transform: scale(0.95) translateY(-20px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
    `;
    document.head.appendChild(style);
  }

  // ─── Utilities ────────────────────────────────────────────────────────────
  function debounce(fn, delay) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }

  // ─── Message Listener ─────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "refreshSettings") {
      chrome.storage.local.get(["fields", "settings"]).then((data) => {
        fields = data.fields || [];
        settings = data.settings || {};
        console.log("[AutoFill] Settings refreshed:", settings);
      });
    }
    if (msg.action === "triggerFill") {
      // Manually trigger fill (auto-navigate will be called from scanAndFill if enabled)
      scanAndFill();
    }
  });

  // ─── Init ─────────────────────────────────────────────────────────────────
  init().then(() => setupAutoRecord());
})();
