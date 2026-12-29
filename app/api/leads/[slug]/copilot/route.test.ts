// All data in this file is invented solely for unit tests. No real project, contact, date, path, or external identifier is used.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const leads = {
    alpha: {
      name: "SYNTHETIC TEST LEAD A",
      source: "referral",
      contact_name: "FICTIONAL CONTACT A",
      contact_email: "",
      contact_phone: "",
      referrer_name: "",
      date_received: "2099-01-01",
      status: "new",
      estimated_value: null,
      notes: "",
      lost_reason: null,
      converted_project_slug: null,
      converted_date: null,
      dropbox_path: "__mi_public_test_fixture__/mock-folder-a",
      contract_stage: "not-sent",
      contract_notes: "",
      notion_page_id: "fake-notion-page-fixture-a",
    },
    beta: {
      name: "SYNTHETIC TEST LEAD B",
      source: "website",
      contact_name: "FICTIONAL CONTACT B",
      contact_email: "",
      contact_phone: "",
      referrer_name: "",
      date_received: "2099-01-02",
      status: "qualified",
      estimated_value: null,
      notes: "",
      lost_reason: null,
      converted_project_slug: null,
      converted_date: null,
      dropbox_path: "__mi_public_test_fixture__/mock-folder-b",
      contract_stage: "not-sent",
      contract_notes: "",
      notion_page_id: "fake-notion-page-fixture-b",
    },
  } as Record<string, Record<string, unknown>>;
  return {
    leads,
    getLeadWithHash: vi.fn((slug: string) => ({ lead: leads[slug], hash: `hash-${slug}` })),
    updateLead: vi.fn((slug: string, lead: Record<string, unknown>) => {
      leads[slug] = lead;
      return { lead };
    }),
    writeLeadMeetingNote: vi.fn((slug: string, meeting: { date: string; id: string }) => (
      `C:\\__mi_public_test_fixture__\\leads\\${slug}\\meetings\\${meeting.date}-${meeting.id}.md`
    )),
    syncLeadToNotion: vi.fn(async (_slug: string, lead: Record<string, unknown>) => ({
      notionSynced: true,
      notionUrl: null,
      notionError: null as string | null,
      lead,
    })),
  };
});

vi.mock("@/lib/content", () => ({
  getLeadMeetingNotes: vi.fn(() => []),
  getLeadSlugs: vi.fn(() => ["alpha", "beta"]),
  getLeadWithHash: mocks.getLeadWithHash,
  writeLeadMeetingNote: mocks.writeLeadMeetingNote,
}));
vi.mock("@/lib/content/leads", () => ({
  leadDir: vi.fn((slug: string) => `C:\\__mi_public_test_fixture__\\leads\\${slug}`),
}));
vi.mock("@/lib/content/leadNotionSync", () => ({
  syncLeadToNotion: mocks.syncLeadToNotion,
}));
vi.mock("@/lib/content/leadMutations", () => ({
  updateLead: mocks.updateLead,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { meetingNoteSchema } from "@/lib/schema";
import { POST } from "./route";

function request(slug: string, body: unknown) {
  return new Request(`http://localhost/api/leads/${slug}/copilot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const updateProposal = {
  id: "fixture-update-a",
  title: "Synthetic fixture update",
  reason: "Exercise mocked update",
  kind: "lead-update",
  data: { contact_name: "FICTIONAL UPDATED CONTACT", status: "qualified" },
};

const meetingProposal = {
  id: "fixture-meeting-a",
  title: "Synthetic fixture meeting",
  reason: "Exercise mocked meeting",
  kind: "lead-meeting",
  data: {
    id: "fixture-meeting-a",
    title: "Synthetic fixture meeting",
    meeting_type: "Site Visit",
    meeting_status: "planned",
    date: "2099-02-01",
    start_time: "10:00",
    end_time: "11:00",
    timezone: "Etc/UTC",
    attendees: ["FICTIONAL ATTENDEE A"],
    objective: "Exercise the fixture meeting handler",
    preparation: ["Prepare synthetic fixture A"],
    agenda_items: [
      { topic: "Fixture agenda A", duration_minutes: 15, desired_outcome: "Mock outcome A" },
      { topic: "Fixture agenda B", duration_minutes: 45, desired_outcome: "Mock outcome B" },
    ],
    raw_notes: "Synthetic raw note",
    summary: "Synthetic summary",
    decisions: [],
    action_items: [],
    open_questions: [],
  },
};

describe("lead copilot apply boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.leads.alpha.contact_name = "FICTIONAL CONTACT A";
    mocks.leads.alpha.status = "new";
    mocks.leads.alpha.notion_page_id = "fake-notion-page-fixture-a";
    mocks.leads.beta.notion_page_id = "fake-notion-page-fixture-b";
    mocks.syncLeadToNotion.mockImplementation(async (_slug, lead) => ({
      notionSynced: true,
      notionUrl: null,
      notionError: null as string | null,
      lead,
    }));
  });

  it("previews without changing Mi or Notion", async () => {
    const response = await POST(request("alpha", { proposal: updateProposal, confirmed: false }), {
      params: Promise.resolve({ slug: "alpha" }),
    });

    expect(response.status).toBe(200);
    expect(mocks.updateLead).not.toHaveBeenCalled();
    expect(mocks.syncLeadToNotion).not.toHaveBeenCalled();
  });

  it("updates only the selected lead and its confirmed Notion page", async () => {
    const response = await POST(request("alpha", {
      proposal: updateProposal,
      confirmed: true,
      destination: "notion",
    }), { params: Promise.resolve({ slug: "alpha" }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.updateLead).toHaveBeenCalledWith(
      "alpha",
      expect.objectContaining({
        name: "SYNTHETIC TEST LEAD A",
        contact_name: "FICTIONAL UPDATED CONTACT",
        status: "qualified",
        notion_page_id: "fake-notion-page-fixture-a",
        dropbox_path: "__mi_public_test_fixture__/mock-folder-a",
      }),
      { expectedHash: "hash-alpha" },
    );
    expect(mocks.syncLeadToNotion).toHaveBeenCalledWith(
      "alpha",
      expect.objectContaining({ notion_page_id: "fake-notion-page-fixture-a" }),
    );
    expect(mocks.updateLead).not.toHaveBeenCalledWith("beta", expect.anything(), expect.anything());
    expect(body.result.notion.status).toBe("synced");
  });

  it("saves a meeting under the selected lead before refreshing its Notion page", async () => {
    const response = await POST(request("beta", {
      proposal: meetingProposal,
      confirmed: true,
      destination: "notion",
    }), { params: Promise.resolve({ slug: "beta" }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    // The proposal is validated before it is written, so the writer sees schema defaults.
    expect(mocks.writeLeadMeetingNote).toHaveBeenCalledWith("beta", meetingNoteSchema.parse(meetingProposal.data));
    expect(mocks.syncLeadToNotion).toHaveBeenCalledWith(
      "beta",
      expect.objectContaining({ notion_page_id: "fake-notion-page-fixture-b" }),
    );
    expect(body.result.local.file).toBe("meetings/2099-02-01-fixture-meeting-a.md");
  });

  it("blocks external writes when the exact lead has no confirmed Notion page", async () => {
    mocks.leads.beta.notion_page_id = null;
    const response = await POST(request("beta", {
      proposal: meetingProposal,
      confirmed: true,
      destination: "notion",
    }), { params: Promise.resolve({ slug: "beta" }) });

    expect(response.status).toBe(409);
    expect(mocks.writeLeadMeetingNote).not.toHaveBeenCalled();
    expect(mocks.syncLeadToNotion).not.toHaveBeenCalled();
  });

  it("rejects a firm-memory-note proposal -- that belongs on the shared /api/leads/memory route", async () => {
    const response = await POST(request("alpha", {
      proposal: {
        id: "fixture-unsupported-a",
        title: "Synthetic unsupported operation",
        reason: "Exercise input rejection",
        kind: "firm-memory-note",
        data: { entry: "Synthetic fixture entry" },
      },
      confirmed: true,
    }), { params: Promise.resolve({ slug: "alpha" }) });

    expect(response.status).toBe(400);
    expect(mocks.updateLead).not.toHaveBeenCalled();
    expect(mocks.writeLeadMeetingNote).not.toHaveBeenCalled();
  });

  it("reports a Notion failure separately after preserving the Mi save", async () => {
    mocks.syncLeadToNotion.mockResolvedValue({
      notionSynced: false,
      notionUrl: null,
      notionError: "Simulated fixture sync failure",
      lead: mocks.leads.beta,
    });
    const response = await POST(request("beta", {
      proposal: meetingProposal,
      confirmed: true,
      destination: "notion",
    }), { params: Promise.resolve({ slug: "beta" }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.writeLeadMeetingNote).toHaveBeenCalledOnce();
    expect(body.result.notion).toEqual({ status: "failed", error: "Simulated fixture sync failure" });
  });
});
