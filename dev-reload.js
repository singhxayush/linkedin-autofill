#!/usr/bin/env node

/**
 * Chrome Extension Hot Reload Dev Server
 * Monitors file changes and outputs reload instructions
 *
 * Usage: npm run dev
 */

const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const fastMode = args.includes("--fast");

// Files to watch (relative to project root)
const filesToWatch = [
  "manifest.json",
  "content.js",
  "background.js",
  "popup.js",
  "popup.html",
  "defaults.js",
  "pages/dashboard.js",
  "pages/dashboard.html",
];

const watchedFiles = {};
let lastChangeTime = 0;
const DEBOUNCE_MS = fastMode ? 300 : 800;

// Colors for terminal output
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
};

function log(msg, color = "reset") {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function logHeader() {
  console.clear();
  log("╔════════════════════════════════════════════════════════════╗", "cyan");
  log(
    "║     LinkedIn AutoFill Pro - Hot Reload Dev Server         ║",
    "bright",
  );
  log("╚════════════════════════════════════════════════════════════╝", "cyan");
  log("");
}

function setupWatchers() {
  filesToWatch.forEach((file) => {
    const fullPath = path.join(__dirname, file);

    try {
      if (fs.existsSync(fullPath)) {
        watchedFiles[file] = fs.statSync(fullPath).mtime;
        if (verbose) log(`✓ Watching: ${file}`, "dim");
      }
    } catch (e) {
      log(`✗ Could not watch: ${file}`, "red");
    }
  });

  log(
    `\n📦 Watching ${Object.keys(watchedFiles).length} files for changes...`,
    "green",
  );
  log(`\n💡 Steps to test changes:`, "blue");
  log(`   1. Make changes to any watched file`, "dim");
  log(`   2. Save the file`, "dim");
  log(`   3. See the reload instruction below`, "dim");
  log(`   4. Go to chrome://extensions/`, "dim");
  log(`   5. Click the refresh icon on "LinkedIn AutoFill Pro"`, "dim");
  log(
    `\n⏳ Watching for changes (${fastMode ? "fast mode" : "normal mode"})...`,
    "yellow",
  );
  log("  Press Ctrl+C to stop\n", "dim");
}

function checkForChanges() {
  const now = Date.now();
  if (now - lastChangeTime < DEBOUNCE_MS) {
    return; // Debounce rapid changes
  }

  let anyChanged = false;
  let changedFiles = [];

  for (const [file, lastMtime] of Object.entries(watchedFiles)) {
    const fullPath = path.join(__dirname, file);
    try {
      const stat = fs.statSync(fullPath);
      const currentMtime = stat.mtime.getTime();

      if (currentMtime > lastMtime) {
        watchedFiles[file] = stat.mtime;
        anyChanged = true;
        changedFiles.push(file);
      }
    } catch (e) {
      // File may have been deleted
    }
  }

  if (anyChanged) {
    lastChangeTime = now;
    onFilesChanged(changedFiles);
  }
}

function onFilesChanged(files) {
  console.clear();
  logHeader();

  log("🔄 Files changed:", "green");
  files.forEach((f) => {
    log(`   ✓ ${f}`, "bright");
  });

  log("\n📋 Reload Instructions:", "cyan");
  log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", "dim");

  log("\n🔹 Option 1: Quick Reload (Recommended)", "yellow");
  log("   1. Open: chrome://extensions/", "dim");
  log('   2. Find "LinkedIn AutoFill Pro"', "dim");
  log("   3. Click the ↻ Refresh button", "dim");

  log("\n🔹 Option 2: Full Extension Reload", "yellow");
  log("   1. Remove the extension (trash icon)", "dim");
  log('   2. Load unpacked: Click "Load unpacked"', "dim");
  log("   3. Select this folder", "dim");

  log("\n🔹 Option 3: Reload Current Tab", "yellow");
  log("   1. Go to any LinkedIn page", "dim");
  log("   2. Press F5 or Cmd+R to reload the page", "dim");

  log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", "dim");

  if (files.some((f) => f === "manifest.json")) {
    log("\n⚠️  manifest.json changed - must fully reload extension!", "red");
  }

  if (files.some((f) => f === "background.js")) {
    log(
      "\n💡 background.js changed - reload extension from extensions page",
      "yellow",
    );
  }

  if (files.some((f) => f.includes("popup") || f.includes("dashboard"))) {
    log(
      "\n💡 UI files changed - reopen the popup/dashboard or refresh LinkedIn tab",
      "yellow",
    );
  }

  if (files.some((f) => f === "content.js" || f === "defaults.js")) {
    log(
      "\n💡 Content or field files changed - refresh your LinkedIn tab to see changes",
      "yellow",
    );
  }

  log("\n✅ Ready for next change...\n", "green");
  log("⏳ Watching for more changes...", "dim");
}

// Start watching
logHeader();
setupWatchers();

// Check for changes every 500ms
const checkInterval = setInterval(checkForChanges, 500);

// Graceful shutdown
process.on("SIGINT", () => {
  clearInterval(checkInterval);
  log("\n\n✋ Hot reload watcher stopped\n", "yellow");
  process.exit(0);
});

process.on("SIGTERM", () => {
  clearInterval(checkInterval);
  process.exit(0);
});
