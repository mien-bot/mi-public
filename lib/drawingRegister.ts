/** Read-only sheet register, adapted from reviewed Mi 1.0.5 grouping logic.
 * The most recent record is not necessarily the last issued record. Preserve the
 * full history and never change the status of an older revision automatically.
 */
import type { DrawingSetEntry } from "@/lib/schema";

export type DrawingStatus = DrawingSetEntry["status"];

export const DRAWING_STATUSES: readonly DrawingStatus[] = ["in-progress", "issued", "superseded"];

export const DRAWING_STATUS_LABELS: Record<DrawingStatus, string> = {
  "in-progress": "In progress",
  issued: "Issued",
  superseded: "Superseded",
};

/** Sheet numbers are compared without case or outer spaces: "a-201" and "A-201" are one sheet. */
export function drawingSheetKey(sheet: string): string {
  return sheet.trim().toLowerCase();
}

export function compareDrawingAge(left: Pick<DrawingSetEntry, "date" | "revision">, right: Pick<DrawingSetEntry, "date" | "revision">): number {
  return left.date.localeCompare(right.date) || left.revision - right.revision;
}

export interface SheetIndexRow {
  sheet: string;
  /** The newest recorded revision by date and then number, whatever its status. */
  current: DrawingSetEntry;
  /** Every other recorded revision, newest first. */
  earlier: DrawingSetEntry[];
}

/** One row per sheet, in sheet-number order ("A-2" before "A-10"). */
export function buildSheetIndex(entries: readonly DrawingSetEntry[]): SheetIndexRow[] {
  const bySheet = new Map<string, DrawingSetEntry[]>();
  for (const entry of entries) {
    const key = drawingSheetKey(entry.sheet);
    bySheet.set(key, [...(bySheet.get(key) ?? []), entry]);
  }
  return [...bySheet.values()]
    .map((revisions) => {
      const [current, ...earlier] = [...revisions].sort((left, right) => compareDrawingAge(right, left));
      return { sheet: current.sheet, current, earlier };
    })
    .sort((left, right) => left.sheet.localeCompare(right.sheet, "en", { numeric: true, sensitivity: "base" }));
}

/** "12 sheets; 9 issued, 2 in progress, 1 superseded" — counted on each sheet's current revision. */
export function sheetIndexLeadLine(rows: readonly SheetIndexRow[]): string {
  if (rows.length === 0) return "No sheets recorded yet";
  const parts = DRAWING_STATUSES.flatMap((status) => {
    const count = rows.filter((row) => row.current.status === status).length;
    return count > 0 ? [`${count} ${DRAWING_STATUS_LABELS[status].toLowerCase()}`] : [];
  });
  return `${rows.length} ${rows.length === 1 ? "sheet" : "sheets"}; ${parts.join(", ")}`;
}
