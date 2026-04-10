# 🚀 LinkedIn AutoFill Pro - Development Setup

## Quick Start

### 1️⃣ Install the Extension

1. Open **Chrome** and navigate to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **"Load unpacked"**
4. Select this folder: `/Users/ayush/Build/projects/linkedin-autofill`
5. ✅ Extension loaded! You should see "LinkedIn AutoFill Pro" in your extensions list

### 2️⃣ Start Hot Reload Watcher

Open a terminal in the project folder and run:

```bash
npm install
npm run dev
```

You'll see a beautiful watcher UI that monitors all your files.

---

## 🔄 How Hot Reload Works

The dev server watches 8 key files for changes:

- `manifest.json` - Extension configuration
- `content.js` - Form detection & filling logic
- `background.js` - Service worker
- `popup.js` & `popup.html` - Extension popup
- `defaults.js` - Default field definitions
- `pages/dashboard.js` & `pages/dashboard.html` - Dashboard UI

When you save any file, you'll see:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔄 Files changed:
   ✓ content.js

📋 Reload Instructions:
🔹 Option 1: Quick Reload (Recommended)
   1. Open: chrome://extensions/
   2. Find "LinkedIn AutoFill Pro"
   3. Click the ↻ Refresh button
```

---

## 🎯 Development Workflow

### **Scenario 1: Editing Content Logic** (content.js)

```
1. Edit content.js (add new feature or fix bug)
2. Save file (Cmd+S)
3. See file change notification in terminal
4. Go to chrome://extensions/
5. Click ↻ Refresh on "LinkedIn AutoFill Pro"
6. Go to any LinkedIn job application
7. Test your changes (they're live!)
```

### **Scenario 2: Editing Popup UI** (popup.html / popup.js)

```
1. Edit popup.html or popup.js
2. Save file
3. See notification in terminal
4. Close & reopen the popup (click extension icon)
5. Your UI changes are live!
```

### **Scenario 3: Editing Dashboard** (pages/dashboard.js)

```
1. Edit dashboard.js or dashboard.html
2. Save file
3. See notification in terminal
4. If dashboard is open: Refresh the page (F5)
5. If closed: Changes auto-save to storage
```

### **Scenario 4: Editing Fields** (defaults.js)

```
1. Edit defaults.js (add/modify field keywords)
2. Save file
3. See notification in terminal
4. Go to any LinkedIn page
5. Refresh the tab (F5)
6. New fields/keywords are loaded!
```

### **Scenario 5: Editing Manifest** (manifest.json)

```
❌ DO NOT edit manifest.json during testing
   If you must: Do full reload from chrome://extensions/
✅ Use Option 2 instead: Remove and reload unpacked
```

---

## 📊 Available npm Commands

```bash
# Standard hot reload (recommended)
npm run dev

# Fast mode - 300ms debounce (faster but may miss changes)
npm run dev:fast

# Verbose mode - shows all watched files
npm run dev:verbose
```

---

## 🛠️ Troubleshooting

### **Changes not showing up?**

1. **Check you hit Refresh button** on chrome://extensions/
2. **If editing content.js**: Refresh the LinkedIn tab (F5)
3. **If editing popup**: Close & reopen the popup
4. **If all else fails**: Remove extension and reload unpacked

### **Dev server crashed?**

```bash
# Stop: Press Ctrl+C
# Restart: npm run dev
```

### **Want to add more files to watch?**

Edit `dev-reload.js`, find the `filesToWatch` array around line 20, and add your file path.

---

## 🔍 File Change Effects

| File                              | Effect                           | Action                                          |
| --------------------------------- | -------------------------------- | ----------------------------------------------- |
| `content.js`                      | Form detection, autofill logic   | Refresh LinkedIn tab or click extension refresh |
| `background.js`                   | Service worker, message handling | Click extension refresh button                  |
| `popup.html` / `popup.js`         | Popup UI and settings            | Close & reopen popup                            |
| `dashboard.html` / `dashboard.js` | Dashboard page                   | Refresh dashboard tab                           |
| `defaults.js`                     | Default field definitions        | Refresh LinkedIn tab                            |
| `manifest.json`                   | Extension configuration          | Full reload recommended                         |

---

## 💡 Pro Tips

### ✅ **Do This:**

- Make small, focused changes
- Test one feature at a time
- Keep dev server running in a separate terminal tab
- Use console (F12) on LinkedIn pages for debugging

### ❌ **Avoid This:**

- Editing multiple files simultaneously
- Editing manifest.json unless necessary
- Relying on auto-reload for manifest changes
- Forgetting to click refresh in chrome://extensions/

---

## 🐛 Debugging

### **Check Console Logs**

1. Open any LinkedIn page
2. Press **F12** to open DevTools
3. Go to **Console** tab
4. Errors from `content.js` appear here
5. Look for messages from the extension

### **Test Specific Features**

- **Autofill**: Open any job application form
- **Unknown Field Modal**: Go to a form, find an unknown field
- **Auto-Navigation**: Enable toggle, click "Fill Current Page Now"
- **Dashboard**: Click "Open Dashboard" in popup

### **Check Storage**

1. Open DevTools (F12)
2. Go to **Application** tab
3. Find **Local Storage** → `chrome-extension://[ID]`
4. View your fields and settings in real-time

---

## 🚨 Common Issues & Fixes

### **Extension not updating after refresh**

**Fix:**

1. Go to `chrome://extensions/`
2. Disable extension (toggle off)
3. Wait 2 seconds
4. Enable extension (toggle on)
5. Try again

### **Changes to content.js not working**

**Fix:**

1. Click refresh on extension
2. Go to the LinkedIn page with the form
3. Press **F5** to reload the page
4. Changes should now work

### **Popup showing old UI**

**Fix:**

1. Close the popup
2. Wait 1 second
3. Reopen the popup by clicking the extension icon
4. Should now show latest changes

### **Storage not updating**

**Fix:**

1. Open DevTools (F12)
2. Go to **Application** → **Local Storage**
3. Find and click your extension storage
4. Right-click → **Delete** (or manually clear entries)
5. Restart the extension

---

## 📝 Development Checklist

Before committing or deploying:

- [ ] Test on multiple LinkedIn job application forms
- [ ] Check console for errors (F12)
- [ ] Verify unknown field modal appears
- [ ] Test auto-fill with various field types
- [ ] Test dropdown filling (both native & custom)
- [ ] Test auto-navigation if enabled
- [ ] Verify export/import works
- [ ] Test with different field values
- [ ] Clear storage and test default fields load

---

## 🎓 Extension Structure Reference

```
linkedin-autofill/
├── manifest.json           # Extension config (MV3)
├── content.js              # Content script (runs on LinkedIn)
├── background.js           # Service worker
├── popup.html/js           # Extension popup UI
├── defaults.js             # Default field definitions
├── package.json            # npm config
├── dev-reload.js           # Hot reload watcher
├── pages/
│   ├── dashboard.html      # Dashboard UI
│   └── dashboard.js        # Dashboard logic
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🎯 Next Steps

1. ✅ Run `npm install` to setup dev tools
2. ✅ Run `npm run dev` to start watching
3. ✅ Make a small change to test (e.g., add a console.log)
4. ✅ Refresh extension and verify it works
5. ✅ Start building new features!

Happy coding! 🚀
