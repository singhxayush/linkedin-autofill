# 🚀 LinkedIn AutoFill Pro - Development Guide

> **Quick Start:** See `GET_STARTED.md` for 60-second setup

---

## 📚 Documentation

Choose your path based on experience:

### 🟢 **First Time Setup?**

👉 Read: **[GET_STARTED.md](GET_STARTED.md)** (5 min read)

- Step-by-step setup
- Visual guides
- Test your first change

### 🔵 **Want Details?**

👉 Read: **[DEV_SETUP.md](DEV_SETUP.md)** (15 min read)

- Complete workflow explained
- Troubleshooting section
- File structure reference

### 🟡 **Need Quick Reminder?**

👉 Check: **[QUICK_START.md](QUICK_START.md)** (2 min reference)

- Command reference
- Keyboard shortcuts
- File guide

---

## ⚡ Hot Reload System

### What is it?

A file watcher that detects changes and tells you exactly what to do to see them in the extension. No more manual extension loading!

### How it works

```
Your Code → Save → Terminal Alert → Reload → Instant Testing
```

### Three Commands

```bash
npm run dev          # Standard watcher (recommended)
npm run dev:fast     # Faster debounce (300ms)
npm run dev:verbose  # Detailed file logging
npm run setup-check  # Verify everything is installed
```

---

## 🎯 One-Time Setup

```bash
# 1. Navigate to project
cd /Users/ayush/Build/projects/linkedin-autofill

# 2. Install dependencies
npm install

# 3. Load extension in Chrome
#    - Go to chrome://extensions/
#    - Enable Developer mode
#    - Click "Load unpacked"
#    - Select this folder

# 4. Start watcher
npm run dev

# Done! ✅
```

---

## 💻 Daily Development Workflow

### Every time you start coding:

```bash
# Terminal 1: Start the watcher
npm run dev

# Terminal 2: Your editor
code .   # or your preferred editor
```

### To test a change:

```
1. Edit file (any watched file)
2. Save (Cmd+S)
3. See notification in terminal
4. Reload extension or page as instructed
5. Test on LinkedIn
```

### To stop:

```bash
# In terminal with dev server:
Ctrl+C
```

---

## 📝 Watched Files

| #   | File                   | Watch | Reload Method                         |
| --- | ---------------------- | ----- | ------------------------------------- |
| 1   | `manifest.json`        | ✓     | Full reload from chrome://extensions/ |
| 2   | `content.js`           | ✓     | Refresh extension + LinkedIn tab      |
| 3   | `background.js`        | ✓     | Refresh extension button              |
| 4   | `popup.html`           | ✓     | Close & reopen popup                  |
| 5   | `popup.js`             | ✓     | Close & reopen popup                  |
| 6   | `defaults.js`          | ✓     | Refresh LinkedIn tab                  |
| 7   | `pages/dashboard.html` | ✓     | Refresh dashboard tab                 |
| 8   | `pages/dashboard.js`   | ✓     | Refresh dashboard tab                 |

---

## 🔧 Troubleshooting

### "npm not found"

→ Install Node.js from [nodejs.org](https://nodejs.org)

### "Changes don't appear"

→ Did you click refresh? Go to chrome://extensions/ and click ↻ on the extension

### "Dev server crashed"

→ Press Ctrl+C in terminal, run `npm run dev` again

### "Want to verify setup?"

→ Run `npm run setup-check`

### "Still stuck?"

→ See **Troubleshooting** section in `DEV_SETUP.md`

---

## 📂 File Structure

```
linkedin-autofill/
├── 📄 manifest.json              ← Extension config
├── 📄 content.js                 ← Form autofill logic
├── 📄 background.js              ← Service worker
├── 📄 popup.html & popup.js       ← Extension popup
├── 📄 defaults.js                ← Field definitions
│
├── 📁 pages/
│   ├── dashboard.html            ← Dashboard UI
│   └── dashboard.js              ← Dashboard logic
│
├── 📁 icons/                      ← Pngs (16, 48, 128)
│
├── 🛠️  dev-reload.js             ← Hot reload watcher
├── 🛠️  setup-check.js            ← Verification script
├── 📦 package.json               ← npm config
│
├── 📚 GET_STARTED.md             ← Quick start (THIS FILE)
├── 📚 DEV_SETUP.md               ← Complete guide
├── 📚 QUICK_START.md             ← Quick reference
└── 📚 README_DEV.md              ← This file
```

---

## 🚀 Next Steps

1. **First time?** → Read `GET_STARTED.md`
2. **Ready to code?** → Run `npm run dev`
3. **Make a change** → Save and reload
4. **Test on LinkedIn** → Open linkedin.com and test
5. **Need help?** → Check `DEV_SETUP.md`

---

## 💡 Pro Tips

### Terminal Setup

Keep 2 terminal tabs open:

- Tab 1: `npm run dev` (always running)
- Tab 2: For git commands/other tasks

### Chrome Setup

Keep 2 Chrome windows:

- Window 1: `chrome://extensions/` (for refresh button)
- Window 2: `linkedin.com` (for testing)

### Testing

- Use F12 on LinkedIn pages to see console logs
- Check Application → Local Storage to see saved fields
- Test with real LinkedIn job application forms

### Code Quality

- Make small changes at a time
- Test each change immediately
- Keep dev server always running

---

## 🎓 Learning Resources

| Topic             | File                                                       |
| ----------------- | ---------------------------------------------------------- |
| Getting started   | `GET_STARTED.md`                                           |
| Full setup        | `DEV_SETUP.md`                                             |
| Quick reference   | `QUICK_START.md`                                           |
| Project structure | See QUICK_START.md section "Extension Structure Reference" |
| Debugging         | See DEV_SETUP.md section "Debugging"                       |
| Troubleshooting   | See DEV_SETUP.md section "Troubleshooting"                 |

---

## 📞 Quick Help

**Q: How do I start developing?**
A: Run `npm run dev` in terminal, then make changes. Reload extension when prompted.

**Q: How often do I need to reload?**
A: After EVERY change you make. Takes ~5-10 seconds total.

**Q: Can I edit multiple files?**
A: Yes! Watcher detects changes in all 8 watched files.

**Q: Do I need to restart npm run dev?**
A: No, it runs continuously. Press Ctrl+C only if you want to stop.

**Q: What if I edit manifest.json?**
A: Full reload needed. Go to chrome://extensions/ → Remove → Load unpacked again.

**Q: Where do I debug console errors?**
A: F12 on any LinkedIn page → Console tab → You'll see errors there.

---

## ✅ Verification Checklist

Before considering setup complete:

- [ ] Node.js installed (check: `node --version`)
- [ ] npm installed (check: `npm --version`)
- [ ] `npm install` completed successfully
- [ ] Extension loaded in Chrome (see it in chrome://extensions/)
- [ ] Developer mode enabled in Chrome
- [ ] `npm run dev` started without errors
- [ ] Made a test change and reloader showed notification
- [ ] Successfully reloaded extension
- [ ] Can see change on LinkedIn page or in popup

---

## 🎉 You're All Set!

You now have:

- ✅ Professional hot reload system
- ✅ File watcher with smart notifications
- ✅ Instant extension reload capability
- ✅ Fast iteration on LinkedIn

**Start developing!** Happy coding! 🚀

---

**Last Updated:** April 10, 2026  
**Hot Reload Version:** 1.0  
**Chrome Manifest:** V3
