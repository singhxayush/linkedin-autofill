# 🔧 LinkedIn AutoFill Pro - DEBUGGING GUIDE

## **How to Debug the Extension**

### **Step 1: Open Developer Console**

1. Open a LinkedIn job application form
2. Press `F12` or `Cmd+Option+J` (Mac) to open DevTools
3. Go to **Console** tab
4. Look for logs starting with `[AutoFill]`

---

## **Step 2: Understanding the Log Flow**

When you click "Easy Apply" or the form opens, you should see:

```
[AutoFill] ✓ INITIALIZED {
  autoFillEnabled: true,
  autoRecordEnabled: true,
  highlightFilled: true,
  autoNavigateEnabled: true,
  autoSwitchToNextJob: false
}
```

**If you see "autoNavigateEnabled: false" → That's the problem!**

---

## **Step 3: Check Each Phase**

### **Phase 1: Auto-Fill Detection**

```
[AutoFill] ✓ Modal found, scanning for fields...
[AutoFill] ✓ Filled 5 field(s)
```

- If you see "✗ No modal detected" → Modal selector is wrong
- If you see "Filled 0 field(s)" → Fields not matching your patterns

### **Phase 2: Navigation Attempt**

```
[AutoFill] ⏳ Starting navigation sequence (max 10 attempts)
[AutoFill] 🔄 ATTEMPT 1/10
[AutoFill] ✓ Modal is open
[AutoFill] Found 8 total fields in modal
[AutoFill] 3 fields are visible
[AutoFill] 3/3 visible fields are filled
[AutoFill] Next button found: true
[AutoFill] 👆 CLICKING NEXT BUTTON
[AutoFill] ✅ Next button clicked!
```

- If you see "Next button found: false" → Button selector is wrong
- If you see "AutoNavigate is DISABLED" → Toggle is OFF in settings

---

## **Step 4: Common Issues & Fixes**

### **Issue: "autoNavigateEnabled: false"**

**Solution:** Open the extension popup and enable "Auto-Navigate & Submit" toggle

### **Issue: "Next button found: false"**

**Solution:** The button selector isn't matching. Run this in console:

```javascript
const modal = document.querySelector(".jobs-easy-apply-modal");
const buttons = modal.querySelectorAll("button");
buttons.forEach((btn, i) => {
  console.log(i, btn.textContent.trim(), btn.className);
});
```

Check what "Next" button looks like, then report it

### **Issue: "Filled 0 field(s)"**

**Solution:** Your field patterns don't match. Check:

1. Field names in the form
2. Run in console:

```javascript
const inputs = document.querySelectorAll("input, select, textarea");
inputs.forEach((inp) => {
  const label =
    inp.getAttribute("aria-label") || inp.getAttribute("placeholder");
  console.log(label, "=", inp.value);
});
```

---

## **Step 5: Force Test It**

In the console, run:

```javascript
// Reload settings
chrome.storage.local.get("settings", (data) => {
  console.log("Current settings:", data.settings);
});

// Manually trigger fill
chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
  chrome.tabs.sendMessage(tabs[0].id, {action: "triggerFill"});
});
```

---

## **Step 6: Submission**

If it still doesn't work after checking these, please share:

1. **Screenshot of the form**
2. **Console logs** (copy-paste everything)
3. **From developer tools → Inspector → Find the "Next" button element and share the HTML**

Example HTML to find:

```html
<button class="..." aria-label="...">Next</button>
```

---

## **Quick Checklist**

- [ ] Extension is reloaded after changes
- [ ] Toggle "Auto-Navigate & Submit" is ON
- [ ] Console shows "[AutoFill] ✓ INITIALIZED"
- [ ] Console shows modal detection message
- [ ] Console shows "🔄 ATTEMPT" messages
- [ ] "Next button found: true" in console

If ANY of these are missing, you found the issue!

---

## **Current Status**

**Defaults Changed:**

- `autoNavigateEnabled` now defaults to `true` (was false)
- Better logging with emojis for clarity
- Retry logic increased to 10 attempts with 800ms delays
- Field counts are tracked during fill

**What this means:** The extension should now:

1. Auto-fill all known fields instantly
2. Automatically press the Next button (no manual click needed)
3. Retry finding the button up to 10 times if it takes time to appear
4. Log everything clearly so you can see exactly what's happening
