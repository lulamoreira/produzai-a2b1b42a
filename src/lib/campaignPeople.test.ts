import { describe, it, expect } from "vitest";
import { effectiveModules, sortPeople, fetchAllExact, type PersonRow } from "./campaignPeople";

describe("effectiveModules", () => {
  it("uses legacy view flags and raises to edit/delete", () => {
    const m = effectiveModules({ can_view_schedules: true, can_edit_schedules: true, can_view_pieces: true, can_delete_pieces: true }, "c1", []);
    expect(m.get("scheduling")).toBe("edit");
    expect(m.get("pieces")).toBe("delete");
    expect(m.has("installations")).toBe(false);
  });
  it("adds v2 grants for the same category only", () => {
    const m = effectiveModules({}, "c1", [
      { category_id: "c1", module_key: "mockup", action: "view" },
      { category_id: "c1", module_key: "mockup", action: "edit" },
      { category_id: "c2", module_key: "adjustments", action: "view" },
    ]);
    expect(m.get("mockup")).toBe("edit");
    expect(m.has("adjustments")).toBe(false);
  });
  it("edit without view does not grant the module", () => {
    expect(effectiveModules({ can_edit_pieces: true }, "c1", []).size).toBe(0);
  });
});

describe("sortPeople", () => {
  const p = (id: string, role: PersonRow["global_role"], name: string, cat: string | null = null): PersonRow => ({
    user_id: id, display_name: name, nickname: null, company: null, job_title: null, phone: null, avatar_url: null,
    approval_status: "approved", last_seen_at: null, first_login_at: null, global_role: role,
    sources: cat ? [{ level: "campanha", category_id: "x", category_name: cat, category_color: null, can_edit: null, suspended: false, created_at: null }] : [],
  });
  it("orders admin, master, category, name", () => {
    const r = sortPeople([p("1", null, "Zé", "B"), p("2", "master", "Ana"), p("3", null, "Ana", "B"), p("4", "admin", "Zico"), p("5", null, "Bia", "A")]);
    expect(r.map((x) => x.user_id)).toEqual(["4", "2", "5", "3", "1"]);
  });
});

describe("fetchAllExact", () => {
  it("throws when rows differ from count", async () => {
    await expect(fetchAllExact(async () => ({ data: [1, 2], error: null, count: 5 }))).rejects.toThrow();
  });
});
