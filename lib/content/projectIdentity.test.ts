// Synthetic test fixtures only: fictional labels, not actual projects, people, addresses, or folders.
import { describe, expect, it } from "vitest";
import { projectMetaIdentityMirror, resolveProjectIdentity } from "./projectIdentity";

const meta = {
  address: "Fictional legacy placeholder",
  client: "Fictional legacy placeholder",
  team: [] as { name: string; role: string }[],
};

const details = {
  address: "Fictional Test Site Alpha (not an address)",
  client_name: "Fictional Test Client Alpha",
  team: [{ name: "Fictional Test Team Member Alpha", role: "Fictional Test Role" }],
};

describe("resolveProjectIdentity", () => {
  it("prefers the details record over the registry", () => {
    expect(resolveProjectIdentity(meta, details)).toEqual({
      address: "Fictional Test Site Alpha (not an address)",
      client: "Fictional Test Client Alpha",
      team: [{ name: "Fictional Test Team Member Alpha", role: "Fictional Test Role" }],
    });
  });

  it("falls back to the registry for anything details leaves blank", () => {
    expect(resolveProjectIdentity(meta, { address: "  ", client_name: "", team: [] })).toEqual({
      address: "Fictional legacy placeholder",
      client: "Fictional legacy placeholder",
      team: [],
    });
  });

  it("uses the registry outright when there is no details record", () => {
    expect(resolveProjectIdentity(meta, null)).toEqual({ address: "Fictional legacy placeholder", client: "Fictional legacy placeholder", team: [] });
  });

  /**
   * A fictional site label in details.yaml and a legacy placeholder in
   * project.yaml must resolve consistently across all display surfaces.
   */
  it("gives one answer no matter which surface asks", () => {
    const fromPage = resolveProjectIdentity(meta, details);
    const fromApi = resolveProjectIdentity(meta, details);
    expect(fromPage).toEqual(fromApi);
  });
});

describe("projectMetaIdentityMirror", () => {
  it("carries populated details values back to the registry", () => {
    expect(projectMetaIdentityMirror(meta, details)).toEqual({
      address: "Fictional Test Site Alpha (not an address)",
      client: "Fictional Test Client Alpha",
      team: [{ name: "Fictional Test Team Member Alpha", role: "Fictional Test Role" }],
    });
  });

  it("never blanks the registry from an empty details field", () => {
    expect(projectMetaIdentityMirror(meta, { address: "", client_name: "", team: [] })).toBeNull();
  });

  it("returns null when the two records already agree", () => {
    expect(projectMetaIdentityMirror(
      { address: "Fictional Test Site Beta (not an address)", client: "Fictional legacy placeholder", team: [{ name: "Fictional Test Team Member Alpha", role: "Fictional Test Role" }] },
      { address: "Fictional Test Site Beta (not an address)", client_name: "Fictional legacy placeholder", team: [{ name: "Fictional Test Team Member Alpha", role: "Fictional Test Role" }] },
    )).toBeNull();
  });

  it("mirrors only the fields that actually differ", () => {
    expect(projectMetaIdentityMirror(
      { address: "Fictional Test Site Beta (not an address)", client: "Fictional legacy placeholder", team: [] },
      { address: "Fictional Test Site Beta (not an address)", client_name: "Fictional Test Client Alpha", team: [] },
    )).toEqual({ client: "Fictional Test Client Alpha" });
  });
});
