#!/usr/bin/env node

/**
 * Setup Verification Helper
 * Checks if all dependencies are installed and ready for development
 */

const fs = require("fs");
const path = require("path");
const {execSync} = require("child_process");

const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  dim: "\x1b[2m",
};

function log(msg, color = "reset") {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function check(title, condition, successMsg = "OK", failMsg = "Missing") {
  const status = condition ? `✓ ${successMsg}` : `✗ ${failMsg}`;
  const color = condition ? "green" : "red";
  console.log(`  ${colors[color]}${status}${colors.reset} - ${title}`);
  return condition;
}

function main() {
  console.clear();
  log("╔════════════════════════════════════════════════════════════╗", "cyan");
  log(
    "║         LinkedIn AutoFill Pro - Setup Check               ║",
    "bright",
  );
  log("╚════════════════════════════════════════════════════════════╝", "cyan");
  log("");

  let allGood = true;

  // Check Node.js
  log("📋 Checking System:", "blue");
  try {
    const nodeVersion = execSync("node --version", {encoding: "utf-8"}).trim();
    check("Node.js installed", true, nodeVersion);
  } catch {
    check(
      "Node.js installed",
      false,
      "",
      "Node.js not found - install from nodejs.org",
    );
    allGood = false;
  }

  // Check npm
  try {
    const npmVersion = execSync("npm --version", {encoding: "utf-8"}).trim();
    check("npm installed", true, npmVersion);
  } catch {
    check("npm installed", false, "", "npm not found");
    allGood = false;
  }

  log("");
  log("📁 Checking Files:", "blue");

  const requiredFiles = [
    "manifest.json",
    "content.js",
    "background.js",
    "popup.html",
    "popup.js",
    "defaults.js",
    "pages/dashboard.html",
    "pages/dashboard.js",
    "dev-reload.js",
    "package.json",
  ];

  requiredFiles.forEach((file) => {
    const exists = fs.existsSync(path.join(__dirname, file));
    check(file, exists);
    if (!exists) allGood = false;
  });

  log("");
  log("📦 Checking Dependencies:", "blue");

  const nodeModulesExists = fs.existsSync(path.join(__dirname, "node_modules"));
  if (nodeModulesExists) {
    check("node_modules directory", true, "installed");
  } else {
    check("node_modules directory", false, "", "run: npm install");
    allGood = false;
  }

  log("");
  log("🔧 Checking Chrome Setup:", "blue");
  log("  ℹ Open chrome://extensions/ to verify:", "dim");
  log("  • Developer mode is enabled (top-right toggle)", "dim");
  log("  • LinkedIn AutoFill Pro is loaded", "dim");

  log("");
  if (allGood) {
    log("✅ All checks passed! Ready to develop.", "green");
    log("");
    log("🚀 Next steps:", "bright");
    log("  1. npm run dev        # Start hot reload watcher", "cyan");
    log("  2. Make a code change and save", "cyan");
    log("  3. Reload extension from chrome://extensions/", "cyan");
    log("  4. Test on linkedin.com", "cyan");
  } else {
    log("❌ Some checks failed. Follow instructions above.", "red");
    log("");
    log("💡 Common fixes:", "yellow");
    log("  • Missing node_modules? Run: npm install", "dim");
    log("  • Missing files? Check your project folder", "dim");
    log(
      '  • Extension not loaded? Go to chrome://extensions/ and "Load unpacked"',
      "dim",
    );
  }

  log("");
  log("═════════════════════════════════════════════════════════════", "dim");
  log("Read DEV_SETUP.md for complete documentation", "dim");
}

main();
