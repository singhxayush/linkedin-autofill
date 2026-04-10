# 🎯 GET STARTED IN 60 SECONDS

## Step 1: Install Dependencies (First Time Only)

```bash
cd /Users/ayush/Build/projects/linkedin-autofill
npm install
```

Takes ~30 seconds. You'll see:

```
added X packages in Xs
```

---

## Step 2: Load Extension in Chrome

### Go to `chrome://extensions/`

```
┌─────────────────────────────────────┐
│ chrome://extensions/                │
└─────────────────────────────────────┘
```

### Enable Developer Mode (top right)

```
Developer mode ☑️
```

### Click "Load unpacked"

```
[Load unpacked]
```

### Select your project folder

```
/Users/ayush/Build/projects/linkedin-autofill
```

### ✅ Extension is now loaded!

You should see "LinkedIn AutoFill Pro" in your extensions list.

---

## Step 3: Start Hot Reload Watcher

Open a new terminal tab and run:

```bash
npm run dev
```

You'll see:

```
╔════════════════════════════════════════════════════════════╗
║     LinkedIn AutoFill Pro - Hot Reload Dev Server         ║
╚════════════════════════════════════════════════════════════╝

📦 Watching 8 files for changes...

💡 Steps to test changes:
   1. Make changes to any watched file
   2. Save the file
   3. See the reload instruction below
   4. Go to chrome://extensions/
   5. Click the refresh icon on "LinkedIn AutoFill Pro"

⏳ Watching for changes (normal mode)...
  Press Ctrl+C to stop
```

**Keep this terminal open while developing!**

---

## Step 4: Make a Change & Test

### Example: Add a console log to test it works

**File: `content.js`**

Find this line (near the bottom):

```javascript
init().then(() => setupAutoRecord());
```

Add a console.log before it:

```javascript
console.log("✅ LinkedIn AutoFill Pro loaded successfully!");
init().then(() => setupAutoRecord());
```

**Save the file** (Cmd+S)

### Watch Terminal Output

You'll see:

```
🔄 Files changed:
   ✓ content.js

📋 Reload Instructions:

🔹 Option 1: Quick Reload (Recommended)
   1. Open: chrome://extensions/
   2. Find "LinkedIn AutoFill Pro"
   3. Click the ↻ Refresh button
```

### Reload Extension

1. Go to `chrome://extensions/`
2. Find **"LinkedIn AutoFill Pro"**
3. Click the **↻ Refresh** button (on the right)

### Test It Works

1. Open any LinkedIn page (or reload if already open)
2. Open DevTools (F12)
3. Go to **Console** tab
4. You should see: `✅ LinkedIn AutoFill Pro loaded successfully!`

✅ **Hot reload is working!**

---

## 🔄 The Development Loop

Now it's just a cycle:

```
┌─────────────────────────────────────┐
│                                     │
│  1. Edit your code                  │
│  2. Save (Cmd+S)                    │
│  3. See notification in terminal    │
│  4. Refresh extension or page       │
│  5. Test changes immediately        │
│                                     │
│  Go to step 1 to keep coding...    │
│                                     │
└─────────────────────────────────────┘
```

Each cycle takes ~5-10 seconds!

---

## 🎓 What Files Are Being Watched?

The watcher monitors these 8 files:

```
✓ manifest.json      - Extension config
✓ content.js         - Form autofill logic
✓ background.js      - Message handling
✓ popup.js           - Popup settings
✓ popup.html         - Popup UI
✓ defaults.js        - Field definitions
✓ dashboard.js       - Dashboard logic
✓ dashboard.html     - Dashboard UI
```

Change any of these → see notification → reload!

---

## 📊 Quick Reference

| Action           | Command               | Terminal           |
| ---------------- | --------------------- | ------------------ |
| Start dev server | `npm run dev`         | ✓ Keep running     |
| Stop dev server  | `Ctrl+C`              | End process        |
| Check setup      | `npm run setup-check` | Run once to verify |
| Verbose mode     | `npm run dev:verbose` | Shows every file   |

---

## 🛑 When Do I Need Full Reload?

| File Changed     | Action                                             |
| ---------------- | -------------------------------------------------- |
| `content.js`     | Refresh extension + reload LinkedIn tab            |
| `popup.html`     | Close & reopen popup                               |
| `popup.js`       | Close & reopen popup                               |
| `dashboard.html` | Refresh dashboard tab (F5)                         |
| `dashboard.js`   | Refresh dashboard tab (F5)                         |
| `defaults.js`    | Refresh LinkedIn tab (F5)                          |
| `background.js`  | Refresh extension from chrome://extensions/        |
| `manifest.json`  | Remove & reload unpacked from chrome://extensions/ |

---

## 💡 Pro Tips

### Tip 1: Keep multiple Chrome windows open

```
Window 1: chrome://extensions/     (for refresh button)
Window 2: linkedin.com/jobs/...    (for testing)
Window 3: DevTools (F12)           (for console logs)
```

### Tip 2: Use console.log() for debugging

```javascript
// Add this in content.js to see logs in LinkedIn page console
console.log("🔍 Found field:", fieldLabel);

// Open F12 → Console on LinkedIn to see it
```

### Tip 3: Test incrementally

Don't make huge changes at once. Small changes = easier testing.

### Tip 4: Keep dev server always running

Leave `npm run dev` running while you code. Just ignore it until you make a change.

---

## 🚀 You're Ready!

Now you can:

- ✅ Edit code
- ✅ See changes instantly
- ✅ Test on LinkedIn
- ✅ Iterate quickly

**Happy coding!** 🎉

---

## 📚 Need More Info?

- **Full setup guide**: Read `DEV_SETUP.md`
- **Quick reference**: See `QUICK_START.md`
- **Troubleshooting**: Check `DEV_SETUP.md` section "Troubleshooting"

---

## ❓ First Time Issues?

### "Extension won't load?"

→ Make sure folder select is: `/Users/ayush/Build/projects/linkedin-autofill`

### "npm command not found?"

→ Install Node.js from nodejs.org

### "Changes aren't showing?"

→ Try full reload: Right-click extension icon → Remove → Load unpacked again

### "Still not working?"

→ Run `npm run setup-check` to verify everything is installed

---

**Congratulations!** 🎊 You now have a professional hot reload dev environment for your extension!
