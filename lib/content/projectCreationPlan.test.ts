// Synthetic test fixtures only: fictional labels, not actual projects, people, addresses, or folders.
import { describe, expect, it } from "vitest";
import {
  buildProjectCreationPlan,
  parseNotionProjectScopes,
  projectSlugFromName,
  safeDropboxFolder,
  safeDropboxFolderList,
} from "./projectCreationPlan";

describe("project slug suggestions", () => {
  const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  it("normalizes fictional project labels and preserves valid slugs", () => {
    expect(projectSlugFromName("00_0000_FICTIONAL Test Site Alpha")).toBe("00-0000-fictional-test-site-alpha");
    expect(projectSlugFromName("fictional-test-site-01")).toBe("fictional-test-site-01");
    expect(projectSlugFromName("fictional-test-site-02")).toBe("fictional-test-site-02");
  });

  it("produces a value the form's own pattern accepts", () => {
    for (const name of ["00_0000_FICTIONAL Test Site Alpha", "  Fictiónal Démo!! ", "Fictional/Test — Site 3", "0000 Fictional. Test Site Beta"]) {
      expect(projectSlugFromName(name)).toMatch(SLUG_PATTERN);
    }
  });

  it("folds punctuation, accents, and repeated separators instead of emitting them", () => {
    expect(projectSlugFromName("Fictiónal  Démo!!")).toBe("fictional-demo");
    expect(projectSlugFromName("Fictional/Test — Site 3")).toBe("fictional-test-site-3");
    expect(projectSlugFromName("0000 Fictional. Test Site Beta")).toBe("0000-fictional-test-site-beta");
  });

  it("returns an empty string when a name carries nothing usable, rather than a bare separator", () => {
    expect(projectSlugFromName("")).toBe("");
    expect(projectSlugFromName("   ")).toBe("");
    expect(projectSlugFromName("___")).toBe("");
  });
});

describe("project creation planning", () => {
  it("returns the public architecture profile folder conventions", () => {
    const plan = buildProjectCreationPlan({
      name: "Fictional Test Project",
      slug: "00-000-fictional-test-alpha",
      client: "",
      location: "",
      status: "not-started",
      workflow: "architecture",
      projectType: null,
      scopes: [],
      dropboxFolder: "00-000 FICTIONAL TEST ALPHA",
    });
    expect(plan.dropbox.folders).toEqual([
      "00_Reference",
      "01_Admin", "02_Pre-Design", "03_Production", "04_Presentation", "05_Plot", "06_Corr", "07_Specs",
      "08_3DModels", "09_SitePhotos",
    ]);
    expect(plan.dropbox.files.map((f) => f.relativePath)).toEqual(["README.md", ".dropboxignore"]);
  });

  it("lets a caller override the profile's default folders entirely", () => {
    const plan = buildProjectCreationPlan({
      name: "Fictional Test Project",
      slug: "00-001-fictional-test-beta",
      client: "",
      location: "",
      status: "not-started",
      workflow: "architecture",
      projectType: null,
      scopes: [],
      dropboxFolder: "00-001 FICTIONAL TEST BETA",
      customFolders: ["01_Admin", "99_FICTIONAL_TEST_CUSTOM"],
    });
    expect(plan.dropbox.folders).toEqual(["01_Admin", "99_FICTIONAL_TEST_CUSTOM"]);
  });

  it("keeps photography intentionally smaller than architecture", () => {
    const base = {
      name: "Fictional Test Photography",
      slug: "00-002-fictional-test-photography",
      client: "",
      location: "",
      status: "not-started" as const,
      projectType: "Photography" as const,
      scopes: [],
      dropboxFolder: "00-002 FICTIONAL TEST PHOTOGRAPHY",
    };
    const photography = buildProjectCreationPlan({ ...base, workflow: "photography" });
    const architecture = buildProjectCreationPlan({
      ...base,
      workflow: "architecture",
      projectType: "Commercial",
    });

    expect(photography.dropbox.folders).toEqual([
      "example-record-17",
      "01_Source",
      "02_Selects-Edits",
      "03_Deliverables",
      "04_Releases-Licensing",
      "99_Archive",
    ]);
    expect(architecture.dropbox.folders.length).toBeGreaterThan(photography.dropbox.folders.length);
    expect(photography.dropbox.folders.join(" ")).not.toMatch(/Permit|MEP|Specification/);
  });

  it("provides a dedicated STUDIO marketing profile with web, media, publishing, and analytics folders", () => {
    const plan = buildProjectCreationPlan({
      name: "00_0000_FICTIONAL TEST MIXED WORK",
      slug: "00-0000-fictional-test-mixed-work",
      client: "Fictional Test Client Alpha",
      location: "",
      status: "in-progress",
      workflow: "marketing",
      projectType: "Marketing",
      scopes: ["Marketing", "Web Design", "Photography", "Content", "Campaigns"],
      dropboxFolder: "00_0000_FICTIONAL TEST MIXED WORK",
    });

    expect(plan.project.workflowLabel).toBe("STUDIO marketing");
    expect(plan.notion).toMatchObject({
      projectType: "Marketing",
      scopes: ["Marketing", "Web Design", "Photography", "Content", "Campaigns"],
    });
    expect(plan.dropbox.folders).toEqual(expect.arrayContaining([
      "01_Brand-Standards",
      "03_Website",
      "06_Photography-Video",
      "09_Published-Deliverables",
      "10_Analytics",
    ]));
  });

  it("uses only explicit Notion classifications and scopes", () => {
    const plan = buildProjectCreationPlan({
      name: "Fictional Test Renovation",
      slug: "00-003-fictional-test-renovation",
      client: "Fictional Test Client Beta",
      location: "Fictional Test Site Gamma (not an address)",
      status: "not-started",
      workflow: "architecture",
      projectType: null,
      scopes: ["SD", "DD"],
      dropboxFolder: "00-003 FICTIONAL TEST RENOVATION",
    });
    expect(plan.notion.projectType).toBeNull();
    expect(plan.notion.scopes).toEqual(["SD", "DD"]);
  });

  it("rejects unsafe Dropbox names and unconfirmed scope values", () => {
    expect(safeDropboxFolder("../FICTIONAL_TEST")).toBeNull();
    expect(safeDropboxFolder("FICTIONAL/TEST")).toBeNull();
    expect(safeDropboxFolder("FICTIONAL TEST FOLDER 00")).toBe("FICTIONAL TEST FOLDER 00");
    expect(parseNotionProjectScopes(["SD", "Invented"])).toBeNull();
    expect(parseNotionProjectScopes(["Marketing", "Other"])).toEqual(["Marketing", "Other"]);
    expect(parseNotionProjectScopes(["SD", "SD", "CA"])).toEqual(["SD", "CA"]);
  });

  it("validates an edited folder list, allowing nested paths but rejecting traversal", () => {
    expect(safeDropboxFolderList(["01_Admin", "99_FICTIONAL_TEST/01_DEMO"])).toEqual(["01_Admin", "99_FICTIONAL_TEST/01_DEMO"]);
    expect(safeDropboxFolderList(["01_Admin", "01_Admin"])).toEqual(["01_Admin"]);
    expect(safeDropboxFolderList(["../FICTIONAL_TEST"])).toBeNull();
    expect(safeDropboxFolderList(["FICTIONAL_TEST", "FICTIONAL/../TEST"])).toBeNull();
    expect(safeDropboxFolderList([])).toBeNull();
    expect(safeDropboxFolderList("fictional-not-an-array")).toBeNull();
    expect(safeDropboxFolderList([123])).toBeNull();
  });
});
