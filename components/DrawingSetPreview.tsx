"use client";

import { useState } from "react";
import { linesFromFiles, linesFromText } from "@/lib/drawingSetPreview";
import { drawingSheetKey } from "@/lib/drawingRegister";

export function DrawingSetPreview() {
  const [mode, setMode] = useState<"list" | "files">("list");
  const [source, setSource] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof linesFromText> | null>(null);
  const [error, setError] = useState("");
  function parse() {
    const lines = source.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1000 || source.length > 128_000) {
      setError("Paste at most 1,000 lines and 128,000 characters.");
      setPreview(null);
      return;
    }
    setError("");
    setPreview(mode === "list" ? linesFromText(source) : linesFromFiles(lines));
  }
  const counts = new Map<string, number>();
  for (const row of preview?.lines ?? []) {
    const key = drawingSheetKey(row.sheet);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return (
    <details className="rounded-lg border border-border p-4">
      <summary className="cursor-pointer text-sm font-medium">Preview a sheet list</summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Paste sheet numbers and titles or filenames, one per line. Mi does not read files, save records, or send this text anywhere.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <label className="text-sm font-medium" htmlFor="drawing-preview-mode">Source format</label>
        <select id="drawing-preview-mode" value={mode} onChange={(e) => { setMode(e.target.value === "files" ? "files" : "list"); setPreview(null); }}
          className="w-fit rounded-md border border-border bg-card px-3 py-2 text-sm">
          <option value="list">Sheet list</option><option value="files">Filenames</option>
        </select>
        <label htmlFor="drawing-preview-source" className="text-sm font-medium">Text to preview</label>
        <textarea id="drawing-preview-source" rows={5} maxLength={128000} value={source}
          onChange={(event) => { setSource(event.target.value); setPreview(null); setError(""); }}
          placeholder={mode === "list" ? "A-101 Floor plan Rev 2\nA-201 Elevations" : "Demo - Sheet - A-101 - Floor plan Rev 2.pdf"}
          className="w-full rounded-md border border-border bg-card p-3 font-mono text-sm" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={parse} disabled={!source.trim()} className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground disabled:opacity-50">Preview</button>
          <button type="button" onClick={() => { setSource(""); setPreview(null); setError(""); }} className="rounded-md border border-border px-3 py-2 text-sm">Clear</button>
        </div>
        {error && <p role="alert" className="text-sm text-status-danger-foreground">{error}</p>}
        {preview && (
          <div aria-live="polite" className="mt-2">
            <p className="text-sm font-medium">{preview.lines.length} recognized · {preview.unread.length} unrecognized</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-border"><th className="px-2 py-2">Sheet</th><th className="px-2 py-2">Title</th><th className="px-2 py-2">Revision</th><th className="px-2 py-2">Check</th></tr></thead>
                <tbody>{preview.lines.map((row) => (
                  <tr key={row.id} className="border-b border-border">
                    <td className="px-2 py-2 font-medium">{row.sheet}</td>
                    <td className="px-2 py-2 break-words">{row.title || "Not stated"}</td>
                    <td className="px-2 py-2">{row.revision || "Not stated"}</td>
                    <td className="px-2 py-2 text-xs text-muted-foreground">{(counts.get(drawingSheetKey(row.sheet)) ?? 0) > 1 ? "Duplicate sheet" : row.revision ? "Review" : "Confirm revision"}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            {preview.unread.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-sm">Unrecognized lines</summary><ul className="mt-2 space-y-1 text-xs text-muted-foreground">{preview.unread.map((line, i) => <li key={i} className="break-all">{line}</li>)}</ul></details>}
          </div>
        )}
      </div>
    </details>
  );
}
