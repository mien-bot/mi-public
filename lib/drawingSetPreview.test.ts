import { describe, expect, it } from "vitest";
import { linesFromText, linesFromFiles, sheetInName } from "./drawingSetPreview";

describe("synthetic sheet list preview", () => {
  it("keeps explicitly stated revisions and preserves unread lines", () => {
    const parsed = linesFromText("A-101 Ground floor plan Rev 02\nS-1 Framing\nNot a drawing");
    expect(parsed.lines.map(({sheet, title, revision}) => ({sheet,title,revision}))).toEqual([
      {sheet:"A-101",title:"Ground floor plan",revision:"2"},
      {sheet:"S-1",title:"Framing",revision:""},
    ]);
    expect(parsed.unread).toEqual(["Not a drawing"]);
  });
  it("reads file names without loading or returning parent paths", () => {
    const parsed = linesFromFiles(["C:\\Example\\Demo - Sheet - A-101 - PLAN Rev 3.pdf", "/example/S-02 - Frame.pdf", "/example/Notes.pdf"]);
    expect(parsed.lines.map(({sheet,revision,file}) => ({sheet,revision,file}))).toEqual([
      {sheet:"A-101",revision:"3",file:"Demo - Sheet - A-101 - PLAN Rev 3.pdf"},
      {sheet:"S-02",revision:"",file:"S-02 - Frame.pdf"},
    ]);
    expect(parsed.unread).toEqual(["Notes.pdf"]);
  });
  it("does not turn a number in a title into a revision", () => {
    expect(sheetInName("Demo - Sheet - A-101 - Level 2.pdf")?.revision).toBe("");
    expect(sheetInName("2026-01-01 Notes.pdf")).toBeNull();
  });
});
