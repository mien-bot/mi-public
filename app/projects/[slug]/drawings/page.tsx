import { notFound } from "next/navigation";
import { getDrawingIndex, getDrawingPhaseDurations, getProjectSlugs, PHASE_LABELS } from "@/lib/content";
import { DrawingSetPreview } from "@/components/DrawingSetPreview";
import { StatusBadge } from "@/components/StatusBadge";
import { buildSheetIndex, drawingSheetKey, sheetIndexLeadLine } from "@/lib/drawingRegister";
import type { DrawingSetEntry } from "@/lib/schema";

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

/** Only the recorded basename can be opened through the existing scoped file route. */
function drawingLink(slug: string, entry: DrawingSetEntry) {
  if (!entry.file || entry.file === "." || entry.file === ".." || /[\\/\u0000-\u001f]/.test(entry.file)) return null;
  return `/api/project-file/${encodeURIComponent(slug)}/drawings/${entry.phase}/${encodeURIComponent(entry.file)}`;
}

function Revision({ slug, entry }: { slug: string; entry: DrawingSetEntry }) {
  const link = drawingLink(slug, entry);
  return (
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className="font-medium underline-offset-4 hover:underline">
            Revision {entry.revision}
          </a>
        ) : <span className="font-medium">Revision {entry.revision}</span>}
        <p className="text-xs text-muted-foreground">{PHASE_LABELS[entry.phase]} · {entry.date}</p>
        {entry.notes && <p className="mt-1 break-words text-sm text-muted-foreground">{entry.notes}</p>}
      </div>
      <StatusBadge status={entry.status} />
    </div>
  );
}

export default async function DrawingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getProjectSlugs().includes(slug)) notFound();

  const entries = getDrawingIndex(slug);
  const rows = buildSheetIndex(entries);
  const phaseDurations = getDrawingPhaseDurations(slug);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="mt-1 font-display text-2xl font-light tracking-wide">Drawing register</h1>
        <p className="mt-2 text-sm text-muted-foreground">{sheetIndexLeadLine(rows)}</p>
      </header>

      {phaseDurations.some((d) => d.durationDays !== null) && (
        <section className="rounded-lg border border-border p-4">
          <h2 className="text-sm font-medium">Estimated phase durations</h2>
          <p className="mt-1 text-xs text-muted-foreground">Based on first recorded drawings in successive phases, not actual time worked.</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            {phaseDurations.filter((d) => d.durationDays !== null).map((d) => (
              <span key={d.phase}>{d.phase.toUpperCase()}: {d.durationDays} day{d.durationDays === 1 ? "" : "s"}</span>
            ))}
          </div>
        </section>
      )}

      <DrawingSetPreview />

      {rows.length === 0 ? (
        <section className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
          No sheets have been added to this project&apos;s drawing index. Recorded revisions will appear here.
        </section>
      ) : (
        <section aria-label="Sheets" className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            Newest recorded revision by date and revision number. An in-progress drawing does not replace an issued drawing automatically.
          </p>
          {rows.map(({ sheet, current, earlier }) => (
            <article key={drawingSheetKey(sheet)} className="rounded-lg border border-border px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-medium">{sheet.trim()}</h2>
                <span className="text-xs text-muted-foreground">{earlier.length + 1} recorded revision{earlier.length ? "s" : ""}</span>
              </div>
              <Revision slug={slug} entry={current} />
              {earlier.length > 0 && (
                <details className="mt-2 border-t border-border pt-3 text-sm">
                  <summary className="cursor-pointer font-medium">Revision history ({earlier.length})</summary>
                  <div className="mt-2 divide-y divide-border">
                    {earlier.map((entry, i) => <Revision key={i} slug={slug} entry={entry} />)}
                  </div>
                </details>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
