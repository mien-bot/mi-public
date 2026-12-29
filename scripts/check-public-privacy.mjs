/**
 * Review-only privacy guard for the tracked public source. This deliberately
 * reports only a category and path (never a matched value). It is not a substitute
 * for Gitleaks, manual fixture/asset review, artifact review or release approval.
 */
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const recordDirs = /^(?:projects|clients|leads|permit-qaqc|library|codes|reference|notion)\//i;
const privateDirs = /(?:^|\/)(?:\.git|\.mi|\.agent|\.claude|\.vscode|\.next|node_modules|dist-installer|coverage|\.tmp|build|out)(?:\/|$)/i;
const protectedExt = /\.(?:pem|key|pfx|p12|crt|cer|keystore|pdf|docx|dwg|rvt|rfa|rte|rft|ifc|3dm|skp|blend|glb|gltf|obj|e57|las|laz|ply|dxf|xlsx|xls|pptx|ppt|doc|csv|db|sqlite3?|zip|7z|tgz|gz|bak|dump|log)$/i;
const address = /\b\d{2,5}\s+(?:[NSEW]\.?\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3}\s+(?:St(?:reet)?|Ave(?:nue)?|Blvd|Road|Rd|Dr(?:ive)?|Ln|Lane|Court|Ct)\b/gi;
const profile = /\b[A-Z]:[\\/]+users[\\/]+([^\\/"'\s]+)/gi;
const generic = /example|test|dummy|fixture|placeholder|sample|synthetic|studio/i;
// Only explicit format placeholders, never allow arbitrary-looking account IDs.
const fixtureId = /^(?:0{8}|1{8}|2{8}|3{8}|4{8}|5{8}|a{8}|b{8}|12345678|01234567|abcdef)/i;
const credential = /(?:-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{24,}|\bsk-[A-Za-z0-9_-]{24,}|\bsl\.[A-Za-z0-9_-]{24,}|\b(?:secret_|ntn_)[A-Za-z0-9_-]{20,}|\bya29\.[A-Za-z0-9_.-]{20,}|\bAIza[A-Za-z0-9_-]{30,})/;
const notionUrl = /https?:\/\/[^\s"'<>]*notion\.(?:so|com)\/[^\s"'<>]*?([0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f])/gi;

function pathIssue(name) {
  if (recordDirs.test(name) && !name.endsWith("/.gitkeep")) return "live-data directory";
  if (privateDirs.test(name)) return "local or generated directory";
  if (protectedExt.test(name)) return "protected document, credential or artifact";
  if (/^\.env/i.test(path.posix.basename(name)) && name !== ".env.example") return "environment file";
  if (name === "docs/notion-project-map.md") return "generated private workspace map";
  return null;
}

function textIssues(name, text) {
  const reasons = new Set();
  if (credential.test(text)) reasons.add("credential-shaped literal");
  if (name === ".env.example") {
    for (const line of text.split(/\r?\n/)) {
      const m = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(line);
      if (!m || !m[2].trim()) continue;
      if (m[1] === "MI_REMOTE_ACCESS" && /^(?:0|false)$/i.test(m[2].trim())) continue;
      if (m[1] === "MI_REMOTE_PROJECT_GRANTS" && /^(?:\[\]|\{\})$/.test(m[2].trim())) continue;
      reasons.add("nonempty environment example value");
    }
  }
  for (const m of text.matchAll(address)) if (!generic.test(m[0])) reasons.add("nonfictional-looking address");
  for (const m of text.matchAll(profile)) if (!generic.test(m[1])) reasons.add("personal-looking profile path");
  for (const m of text.matchAll(notionUrl)) if (!fixtureId.test(m[1])) reasons.add("non-placeholder Notion page identifier");
  return [...reasons];
}

if (process.argv.includes("--self-test")) {
  assert.equal(pathIssue("projects/private" + ".yaml"), "live-data directory");
  assert.equal(pathIssue("projects/.gitkeep"), null);
  assert.equal(pathIssue(".next/server/a.js"), "local or generated directory");
  assert.equal(pathIssue("docs/report" + ".pdf"), "protected document, credential or artifact");
  assert.equal(pathIssue(".env.local"), "environment file");
  assert.deepEqual(textIssues(".env.example", "NOTION_API_KEY=\nMI_REMOTE_ACCESS=0\nMI_REMOTE_PROJECT_GRANTS={}"), []);
  assert.deepEqual(textIssues(".env.example", "NOTION_API_KEY=" + "synthetic-sentinel"), ["nonempty environment example value"]);
  assert.deepEqual(textIssues("fixture.ts", "9001 Example St"), []);
  assert.deepEqual(textIssues("fixture.ts", ["9001", "Unqualified", "St"].join(" ")), ["nonfictional-looking address"]);
  assert.deepEqual(textIssues("fixture.ts", ["C:", "Users", "ExampleUser", "demo"].join("\\")), []);
  assert.deepEqual(textIssues("fixture.ts", ["C:", "Users", "ProfileName", "demo"].join("\\")), ["personal-looking profile path"]);
  console.log("Public privacy guard self-test passed.");
  process.exit(0);
}

const records = execFileSync("git", ["ls-files", "--stage", "-z"], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\0").filter(Boolean);
const issues = [];
for (const record of records) {
  const split = record.indexOf("\t");
  const mode = record.slice(0, split).split(" ")[0];
  const name = record.slice(split + 1);
  const reason = pathIssue(name);
  if (reason) { issues.push([name, reason]); continue; }
  if (!/^100(?:644|755)$/.test(mode) || !lstatSync(name).isFile()) {
    issues.push([name, "nonregular file, symlink or submodule"]); continue;
  }
  const bytes = readFileSync(name);
  if (recordDirs.test(name) && bytes.length !== 0) { issues.push([name, "nonempty record-directory placeholder"]); continue; }
  // Icons and fonts are reviewed separately for content and embedded metadata.
  if (/\.(?:png|ico|woff2)$/i.test(name) && /^(?:app\/icon\.png$|assets\/|public\/|docs\/screenshots\/fictional-(?:projects|drawing-register)\.png$)/i.test(name)) continue;
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { issues.push([name, "unreviewed binary file"]); continue; }
  for (const reason of textIssues(name, text)) issues.push([name, reason]);
}
for (const [name, reason] of issues) console.error(`${reason}: ${name}`);
console.log(`Reviewed ${records.length} tracked entries; ${issues.length} privacy-guard findings.`);
if (issues.length) process.exitCode = 1;
