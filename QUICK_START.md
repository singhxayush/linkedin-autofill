# 🚀 QUICK REFERENCE: Hot Reload Development

## One-Time Setup

```bash
cd /Users/ayush/Build/projects/linkedin-autofill
npm install
```

## Start Development

```bash
npm run dev
```

This opens a file watcher that detects changes and tells you what to do.

---

## Edit → Test Workflow

### For any code change:

1. **Edit** your file (content.js, popup.js, etc.)
2. **Save** (Cmd+S)
3. **Watch terminal** for change notification
4. **Reload extension**:
   - Go to `chrome://extensions/`
   - Find "LinkedIn AutoFill Pro"
   - Click the **↻ Refresh** button
5. **Test** on [linkedin.com](https://linkedin.com)

---

## File Guide

| File                | Purpose             | Reload Method              |
| ------------------- | ------------------- | -------------------------- |
| `content.js`        | Form autofill logic | Refresh ext + LinkedIn tab |
| `background.js`     | Message handling    | Refresh ext button         |
| `popup.html/js`     | Popup UI            | Close & reopen popup       |
| `dashboard.html/js` | Dashboard page      | F5 in dashboard tab        |
| `defaults.js`       | Field definitions   | Refresh LinkedIn tab       |

---

## Terminal Commands

```bash
npm run dev          # Standard watcher
npm run dev:fast     # Faster (300ms)
npm run dev:verbose  # Show all files
Ctrl+C              # Stop watcher
```

---

## Keyboard Shortcuts

| Action           | Key                            |
| ---------------- | ------------------------------ |
| Reload extension | Go to chrome://extensions/ + ↻ |
| Reload page      | F5 or Cmd+R                    |
| DevTools         | F12 or Cmd+Opt+I               |
| Open popup       | Click the ⚡ extension icon    |

---

## Quick Fixes

**Changes not working?**

- Stop watcher: `Ctrl+C`
- Restart: `npm run dev`
- Or: Remove & reload extension from chrome://extensions/

**Want to see live console output?**

- Go to any LinkedIn page
- Press F12 → Console tab
- Errors from your code appear there

---

## Testing Checklist

- [ ] Extension loads without errors
- [ ] Can see fields in popup
- [ ] Unknown field modal appears
- [ ] Auto-fill works on LinkedIn forms
- [ ] Next button auto-clicks (if enabled)
- [ ] Dashboard opens correctly

---

**Total time to test a change: ~10 seconds after saving!** ⚡
