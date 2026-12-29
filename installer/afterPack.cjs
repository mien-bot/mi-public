/* eslint-disable @typescript-eslint/no-require-imports -- electron-builder loads this CommonJS hook */
const fs = require("node:fs");
const path = require("node:path");
const asar = require("@electron/asar");

const FORBIDDEN_BASENAMES = new Set([".env", ".env.local", "project-map.json", "credentials.json", "token.json"]);
const FORBIDDEN_SEGMENTS = new Set([
  "clients",
  "leads",
  "projects",
  "codes",
  "reference",
  "library",
  "permit-qaqc",
  "notion",
  ".git",
  ".agent",
  ".claude",
  ".vscode",
  ".mi",
  ".tmp",
]);
const SECRET_PATTERNS = [
  /NOTION_API_KEY\s*=\s*\S+/i,
  /\bsecret_[A-Za-z0-9_-]{20,}\b/,
  // Reject any Windows or POSIX profile path rather than a particular person's profile.
  /[A-Z]:[\\/]+Users[\\/]+[^\\/"'\r\n]+[\\/]+/i,
  /(?:\/Users\/|\/home\/)[^/"'\r\n]+\//i,
];
const TEXT_FILE_PATTERN = /\.(?:js|json|md|ya?ml|txt|env)$/i;
const MAX_SCANNED_TEXT_BYTES = 32_000_000;
const FORBIDDEN_EXTENSION = /\.(?:pem|key|pfx|p12|keystore|sqlite3?|db|rvt|rfa|rte|rft|ifc|3dm|skp|blend|glb|gltf|obj|e57|las|laz|ply|dwg|dxf|pdf|docx|doc|xlsx|xls|pptx|ppt|csv|log|bak|dump)$/i;

function normalizedRelative(value) {
  return value.replace(/^[/\\]+/, "").replaceAll("\\", "/");
}

function inspectEntry(relativePath, size, readContent, violations) {
  const relative = normalizedRelative(relativePath);
  const segments = relative.split("/");
  const basename = path.posix.basename(relative).toLowerCase();
  if (FORBIDDEN_BASENAMES.has(basename) || (basename.startsWith(".env") && basename !== ".env.example")) violations.push("local configuration");
  if (FORBIDDEN_SEGMENTS.has(segments[0].toLowerCase())) violations.push("live data or private directory");
  if (FORBIDDEN_EXTENSION.test(relative)) violations.push("protected file type");
  if (TEXT_FILE_PATTERN.test(relative)) {
    if (size > MAX_SCANNED_TEXT_BYTES) { violations.push("text artifact exceeds scan limit"); return; }
    const text = readContent().toString("utf8");
    if (SECRET_PATTERNS.some((pattern) => pattern.test(text))) violations.push("credential or absolute profile path");
  }
}

function walk(root) {
  const files = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) files.push(...walk(target));
    else if (entry.isFile()) files.push(target);
  }
  return files;
}

function scanDirectory(appRoot, violations) {
  for (const file of walk(appRoot)) {
    const relative = path.relative(appRoot, file);
    const stat = fs.statSync(file);
    inspectEntry(relative, stat.size, () => fs.readFileSync(file), violations);
  }
}

function scanArchive(archivePath, violations) {
  asar.uncache(archivePath);
  const entries = asar.listPackage(archivePath, { isPack: false });
  if (!entries.length) throw new Error("Packaged ASAR is empty; privacy scan cannot verify its contents.");
  for (const archivedPath of entries) {
    const archiveLookupPath = archivedPath.replace(/^[/\\]+/, "");
    const relative = normalizedRelative(archivedPath);
    let stat;
    try {
      stat = asar.statFile(archivePath, archiveLookupPath, false);
    } catch {
      throw new Error("Packaged ASAR has an unreadable entry; privacy scan cannot verify its contents.");
    }
    if ("link" in stat) throw new Error("Packaged ASAR contains an unreviewed link.");
    if ("files" in stat) continue;
    inspectEntry(
      relative,
      stat.size,
      () => asar.extractFile(archivePath, archiveLookupPath, false),
      violations,
    );
  }
  asar.uncache(archivePath);
}

module.exports = async function scanPackagedApplication(context) {
  const resourcesRoot = path.join(context.appOutDir, "resources");
  const appRoot = path.join(resourcesRoot, "app");
  const archivePath = path.join(resourcesRoot, "app.asar");
  const runtimeRoot = path.join(resourcesRoot, "app-runtime");
  const violations = [];

  if (fs.existsSync(appRoot)) {
    scanDirectory(appRoot, violations);
  } else if (fs.existsSync(archivePath)) {
    scanArchive(archivePath, violations);
  } else {
    throw new Error("Packaged application payload was not found for security scanning.");
  }
  if (fs.existsSync(runtimeRoot)) scanDirectory(runtimeRoot, violations);

  if (violations.length) {
    throw new Error(
      `Forbidden content found in packaged output (${violations.length} findings):\n${[...new Set(violations)].join("\n")}`,
    );
  }
};
