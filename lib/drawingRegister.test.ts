import { describe, expect, it } from "vitest";
import type { DrawingSetEntry } from "@/lib/schema";
import { buildSheetIndex, compareDrawingAge, sheetIndexLeadLine } from "./drawingRegister";

const sheet = (value: Partial<DrawingSetEntry> = {}): DrawingSetEntry => ({
  sheet: "A-02", revision: 1, phase: "sd", date: "2026-02-01",
  file: "A-02-r1.pdf", status: "issued", ...value,
});

describe("drawing register (fictional records)", () => {
  it("groups sheet aliases and preserves each version in chronological order", () => {
    const first = sheet();
    const current = sheet({ sheet: " a-02 ", revision: 1, phase: "dd", date: "2026-03-01", status: "in-progress" });
    const prior = sheet({ revision: 2, date: "2026-02-18", status: "superseded" });
    const records = [first, sheet({ sheet: "A-10" }), current, prior];
    const snapshot = structuredClone(records);
    const rows = buildSheetIndex(records);
    expect(rows.map((row) => row.sheet.trim().toUpperCase())).toEqual(["A-02", "A-10"]);
    expect(rows[0].current).toEqual(current);
    expect(rows[0].earlier).toEqual([prior, first]);
    expect(records).toEqual(snapshot);
  });

  it("uses revision number to break same-date ties", () => {
    expect(compareDrawingAge(sheet({ revision: 3 }), sheet({ revision: 2 }))).toBeGreaterThan(0);
  });

  it("counts the status of only the newest recorded revision", () => {
    const rows = buildSheetIndex([sheet(), sheet({ revision: 2, date: "2026-03-03", status: "in-progress" }),
      sheet({ sheet: "S-01", status: "superseded" })]);
    expect(sheetIndexLeadLine(rows)).toBe("2 sheets; 1 in progress, 1 superseded");
    expect(sheetIndexLeadLine([])).toBe("No sheets recorded yet");
  });

  it("does not discard duplicate records or imply supersession", () => {
    const first = sheet();
    const rows = buildSheetIndex([first, { ...first, notes: "Second fictional entry" }]);
    expect(rows).toHaveLength(1);
    expect(rows[0].earlier).toHaveLength(1);
  });
});
