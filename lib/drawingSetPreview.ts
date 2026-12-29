/** Read-only sheet-list parser adapted from the Mi 1.0.5 drawing-set logic.
 * Inputs are explicitly pasted by the user, never loaded from disk or sent to a service.
 * Only a stated revision is parsed; missing revisions remain blank.
 */
export interface SetLine {
  id: string;
  /** Left out of the save when false. */
  taken: boolean;
  sheet: string;
  title: string;
  /** As typed. Empty until it is given. */
  revision: string;
  file: string;
  /** Where in the source it was read: "page 7", or the file's name. */
  read: string;
}

/** A-101, A2.01, S100, FP-1.2: letters, then numbers, as a sheet is called. */
const SHEET = String.raw`[A-Z]{1,3}[-. ]?\d{1,3}(?:[.-]\d{1,2})?[A-Z]?`;
const AT_START = new RegExp(`^(${SHEET})(?=$|[\\s,;:|\\t–—-])[\\s,;:|\\t–—-]*(.*)$`);
/** Behind a separator, not inside a word or a date: Revit names a sheet's file "Project - Sheet - A-101 - FLOOR PLAN". */
const IN_NAME = new RegExp(`(?:^|\\s-\\s|_|^Sheet\\s)(${SHEET})(?=$|[\\s_-])[\\s_-]*(.*)$`);
const REVISION = /[\s_([-]*\brev(?:ision)?[\s._-]*(\d{1,3})\b\)?\]?/i;

function splitRevision(text: string): { title: string; revision: string } {
  const spaced = text.replace(/_/g, " "), found = REVISION.exec(spaced);
  const title = (found ? spaced.slice(0, found.index) + spaced.slice(found.index + found[0].length) : spaced).replace(/^[\s,;:|–—-]+|[\s,;:|–—-]+$/g, "").replace(/\s+/g, " ");
  return { title, revision: found ? String(Number(found[1])) : "" };
}

/** What a person pasted: "A-102 Second floor plan", one per line. A line without a sheet number is handed back, not dropped. */
export function linesFromText(text: string): { lines: SetLine[]; unread: string[] } {
  const lines: SetLine[] = [], unread: string[] = [];
  for (const raw of text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)) {
    const found = AT_START.exec(raw);
    if (!found) { unread.push(raw); continue; }
    const { title, revision } = splitRevision(found[2]);
    lines.push({ id: `t${lines.length}`, taken: true, sheet: found[1].trim(), title, revision, file: "", read: "pasted" });
  }
  return { lines, unread };
}

const nameOf = (path: string) => path.split(/[\\/]/).pop() ?? path;

/** The sheet a file's own name gives, or null. "Demo - Sheet - A-101 - FLOOR PLAN.pdf" is A-101. */
export function sheetInName(path: string): { sheet: string; title: string; revision: string } | null {
  const own = nameOf(path).replace(/\.[a-z0-9]{2,5}$/i, "");
  // The last one named, because a project's number comes before the sheet's.
  const at = own.lastIndexOf("Sheet - ");
  const found = IN_NAME.exec(at >= 0 ? own.slice(at + "Sheet - ".length) : own);
  return found ? { sheet: found[1], ...splitRevision(found[2]) } : null;
}

export function linesFromFiles(paths: readonly string[]): { lines: SetLine[]; unread: string[] } {
  const lines: SetLine[] = [], unread: string[] = [];
  for (const path of paths) {
    const found = sheetInName(path);
    if (!found) { unread.push(nameOf(path)); continue; }
    lines.push({ id: `f${lines.length}`, taken: true, ...found, file: nameOf(path), read: nameOf(path) });
  }
  return { lines: lines.sort((a, b) => a.sheet.localeCompare(b.sheet, "en", { numeric: true })), unread };
}
