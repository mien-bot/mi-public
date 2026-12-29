/**
 * Create only synthetic architectural records in a NEW, explicit directory.
 * Never reads existing workspaces, external accounts, or project files.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { dump } from "js-yaml";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const [destination, ...extra] = process.argv.slice(2);
if (!destination || extra.length) {
  console.error("Usage: node scripts/create-demo-workspace.mjs <new-directory>");
  process.exit(1);
}
const root = path.resolve(destination);
// No recursive creation or overwrite: the destination must not already exist.
await fs.mkdir(root, { mode: 0o700 });
const write = (name, contents) => fs.writeFile(path.join(root, name), contents, { flag: "wx", mode: 0o600 });
const demo = [
  {
    slug: "demo-aster-library",
    name: "Demo · Aster Library",
    type: "institutional",
    drawings: [
      { sheet: "A-100", revision: 1, phase: "sd", date: "2026-01-09", status: "issued", notes: "Fictional schematic plan review." },
      { sheet: "A-100", revision: 2, phase: "dd", date: "2026-02-12", status: "in-progress", notes: "Illustrative layout coordination." },
      { sheet: "A-200", revision: 1, phase: "sd", date: "2026-01-09", status: "superseded", notes: "Earlier fictional elevation." },
      { sheet: "A-200", revision: 2, phase: "dd", date: "2026-02-06", status: "issued", notes: "Illustrative revised elevation." },
      { sheet: "A-300", revision: 1, phase: "dd", date: "2026-02-07", status: "issued", notes: "Illustrative building sections." },
      { sheet: "A-400", revision: 1, phase: "cd", date: "2026-03-23", status: "in-progress", notes: "Fictional detail coordination." },
    ],
  },
  {
    slug: "demo-juniper-workshop",
    name: "Demo · Juniper Workshop",
    type: "tenant-improvement",
    drawings: [
      { sheet: "A-101", revision: 1, phase: "sd", date: "2026-02-02", status: "issued", notes: "Fictional space plan." },
      { sheet: "A-201", revision: 1, phase: "dd", date: "2026-03-02", status: "in-progress", notes: "Illustrative finish coordination." },
    ],
  },
];
for (const dir of ["projects", "clients", "leads", "codes", "library", "permit-qaqc", "reference/mep-faq"]) {
  await fs.mkdir(path.join(root, dir), { recursive: true, mode: 0o700 });
}
for (const project of demo) {
  const projectDir = `projects/${project.slug}`;
  await fs.mkdir(path.join(root, projectDir, "drawings"), { recursive: true, mode: 0o700 });
  await write(`${projectDir}/project.yaml`, dump({
    name: project.name, address: "Fictional location (no street address)", client: "Fictional demo client",
    status: "in-progress", building_type: project.type, start_date: "2026-01-01", team: [],
    dropbox_path: null, notion_page_id: null, client_id: null, content_location: "local",
  }));
  const entries = [];
  for (const drawing of project.drawings) {
    const file = `${drawing.sheet}-R${drawing.revision}.pdf`;
    const doc = await PDFDocument.create();
    doc.setTitle("Synthetic Mi demo — not a construction document");
    doc.setAuthor("Mi demonstration");
    doc.setCreator("Mi demonstration");
    doc.setProducer("Mi demonstration");
    const page = doc.addPage([720, 480]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText("FICTIONAL DEMO · NOT FOR CONSTRUCTION", { x: 40, y: 420, size: 15, font, color: rgb(0.12, 0.22, 0.35) });
    page.drawText(`${drawing.sheet}  |  Revision ${drawing.revision}`, { x: 40, y: 360, size: 24, font });
    page.drawText("No actual site, client, drawing or project is represented.", { x: 40, y: 312, size: 12, font });
    page.drawRectangle({ x: 40, y: 80, width: 640, height: 196, borderColor: rgb(0.5, 0.6, 0.72), borderWidth: 1 });
    await fs.mkdir(path.join(root, projectDir, "drawings", drawing.phase), { recursive: true, mode: 0o700 });
    await write(`${projectDir}/drawings/${drawing.phase}/${file}`, await doc.save());
    entries.push({ ...drawing, file });
  }
  await write(`${projectDir}/drawings/index.yaml`, dump(entries));
}
console.log("Created two fictional projects in a new local demo directory.");
