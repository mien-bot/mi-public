// All data in this file is invented solely for unit tests. No real project, contact, date, path, or external identifier is used.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const sep = process.platform === "win32" ? "\\" : "/";
  const root = process.platform === "win32" ? "C:\\__mi_public_test_fixture__\\lead-a" : "/__mi_public_test_fixture__/lead-a";
  const file = [root, "meetings", "2099-02-02-fixture-meeting-b.md"].join(sep);
  return {
    root,
    updateLeadMeetingNote: vi.fn(() => file),
    writeLeadMeetingNote: vi.fn(() => file),
  };
});

vi.mock("@/lib/content", () => ({
  getLeadSlugs: vi.fn(() => ["fixture-lead-a"]),
  isValidIanaTimezone: vi.fn(() => true),
  leadDir: vi.fn(() => mocks.root),
  updateLeadMeetingNote: mocks.updateLeadMeetingNote,
  writeLeadMeetingNote: mocks.writeLeadMeetingNote,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { meetingNoteSchema } from "@/lib/schema";
import { POST } from "./route";

const meeting = {
  id: "fixture-meeting-b",
  title: "Synthetic fixture meeting",
  meeting_type: "Client Meeting",
  meeting_status: "completed",
  date: "2099-02-02",
  start_time: "10:00",
  end_time: "11:00",
  timezone: "Etc/UTC",
  attendees: ["FICTIONAL ATTENDEE A", "FICTIONAL ATTENDEE B"],
  objective: "Exercise the mocked meeting handler",
  preparation: ["Prepare synthetic fixture B"],
  agenda_items: [{ topic: "Fixture agenda item", duration_minutes: 60, desired_outcome: "Mock outcome" }],
  raw_notes: "Synthetic raw note",
  summary: "Synthetic fixture summary",
  decisions: ["Synthetic fixture decision"],
  action_items: [],
  open_questions: [],
};

function request(body: unknown) {
  return new Request("http://localhost/api/leads/fixture-lead-a/meetings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("lead meeting update boundary", () => {
  beforeEach(() => vi.clearAllMocks());

  it("previews without writing lead data", async () => {
    const response = await POST(request({ confirmed: false, operation: "create", meeting }), {
      params: Promise.resolve({ slug: "fixture-lead-a" }),
    });

    expect(response.status).toBe(200);
    expect(mocks.writeLeadMeetingNote).not.toHaveBeenCalled();
  });

  it("completes an existing lead agenda with its captured hash", async () => {
    const expectedHash = "c".repeat(64);
    const response = await POST(request({ confirmed: true, operation: "update", expectedHash, meeting }), {
      params: Promise.resolve({ slug: "fixture-lead-a" }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    // The route hands the writer a schema-parsed meeting, so defaults are already applied.
    expect(mocks.updateLeadMeetingNote).toHaveBeenCalledWith("fixture-lead-a", meetingNoteSchema.parse(meeting), expectedHash);
    expect(mocks.writeLeadMeetingNote).not.toHaveBeenCalled();
    expect(body).toMatchObject({ saved: true, updated: true, file: "meetings/2099-02-02-fixture-meeting-b.md" });
  });

  it("rejects converting a planned record into another planned record", async () => {
    const response = await POST(request({
      confirmed: true,
      operation: "update",
      expectedHash: "d".repeat(64),
      meeting: { ...meeting, meeting_status: "planned" },
    }), { params: Promise.resolve({ slug: "fixture-lead-a" }) });

    expect(response.status).toBe(400);
    expect(mocks.updateLeadMeetingNote).not.toHaveBeenCalled();
  });
});
