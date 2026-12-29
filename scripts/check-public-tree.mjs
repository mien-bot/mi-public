// Public release gate. Inspect only paths present in Git's index: never walk personal workspaces.
import { execFileSync } from "node:child_process";
import { lstatSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const contentRoots = /^(projects|clients|leads|codes|library|permit-qaqc|reference|notion)\//i;
const placeholders = new Set(["projects/.gitkeep", "clients/.gitkeep", "leads/.gitkeep", "codes/.gitkeep", "library/.gitkeep", "permit-qaqc/.gitkeep", "reference/mep-faq/.gitkeep"]);
const unsafePath = /(?:^|\/)(?:\.git|\.claude|\.agent|\.codex|\.mi|\.tmp[^/]*|\.next|node_modules|dist-installer|coverage|build|out)(?:\/|$)/i;
const sensitiveExt = /\.(?:pem|key|pfx|p12|ppk|kdbx|log|sqlite3?|db|pdf|docx?|xlsx?|pptx?|dwg|rvt|ifc|rfa|glb|gltf|zip|7z|tar|gz|exe|msi|dmg|pkg|tsbuildinfo)$/i;
const reviewedPublicBinaries = new Set(["assets/mi-icon.png", "assets/mi-icon.ico", "app/icon.png", "public/icons/mi-180.png", "public/icons/mi-192.png", "public/icons/mi-512.png", "public/fonts/architects-daughter-400.woff2", "public/fonts/cascadia-code-400.woff2", "public/fonts/cascadia-code-600.woff2", "public/fonts/ibm-plex-mono-400.woff2", "public/fonts/ibm-plex-mono-600.woff2", "public/fonts/share-tech-mono-400.woff2", "public/fonts/ubuntu-mono-400.woff2", "public/fonts/ubuntu-mono-700.woff2", "docs/screenshots/fictional-projects.png", "docs/screenshots/fictional-drawing-register.png"]);
const issues = [];
for (const file of files) {
  if ((contentRoots.test(file) && !placeholders.has(file)) || unsafePath.test(file) ||
      (/(?:^|\/)\.env[^/]*$/i.test(file) && file !== ".env.example") ||
      sensitiveExt.test(file) || file === "docs/notion-project-map.md") {
    issues.push(file);
    continue;
  }
  // Data-bearing or opaque additions are deny-by-default. Reviewed fonts and icons are retained.
  if (/\.(?:png|ico|jpe?g|webp|svg|gif|mp4|mov|heic|woff2?|ttf|otf)$/i.test(file) &&
      !reviewedPublicBinaries.has(file)) {
    issues.push(file);
    continue;
  }
  if (lstatSync(file).isSymbolicLink()) issues.push(file);
}
if (issues.length) {
  console.error("Public tree has " + issues.length + " prohibited or unreviewed tracked path(s):");
  // Paths are printed locally for the developer; do not publish unredacted logs.
  for (const file of issues) console.error(file);
  process.exit(1);
}
console.log("Public tree path gate passed (" + files.length + " tracked files). Run independent content, history and artifact scans too.");
