import { describe, expect, it } from "vitest";
import { registrationNotificationUrl, registrationUsers } from "./registrationNotification";

describe("signup notification navigation", () => {
  it("opens the users editor from the legacy signup message", () => {
    const url = registrationNotificationUrl({ type: "novo_usuario_pendente", body: "Rosana se cadastrou e aguarda aprovação.", action_url: "/approvals", metadata: {} });
    const params = new URLSearchParams(url?.split("?")[1]);
    expect(params.get("tab")).toBe("users");
    expect(params.get("registrationName")).toBe("Rosana");
    expect(registrationUsers([{ user_id: "rosana", display_name: "Rosana" }, { user_id: "other", display_name: "Rosana Silva" }], null, params.get("registrationName")).map(u => u.user_id)).toEqual(["rosana"]);
  });
  it("uses the registered user's ID rather than a name when available", () => {
    const url = registrationNotificationUrl({ type: "novo_usuario_pendente", body: "Old name", action_url: "/approvals", metadata: { new_user_id: "registered-user" } });
    expect(new URLSearchParams(url?.split("?")[1]).get("userId")).toBe("registered-user");
    expect(registrationUsers([{ user_id: "registered-user", display_name: "New name" }], "registered-user", "Old name")).toHaveLength(1);
  });
  it("does not choose an arbitrary user when legacy names are duplicated", () => {
    expect(registrationUsers([{ user_id: "1", display_name: "Rosana" }, { user_id: "2", display_name: "Rosana" }], null, "Rosana")).toHaveLength(2);
  });
  it("never opens another user when the registered user is unavailable", () => {
    expect(registrationUsers([{ user_id: "1", display_name: "Rosana" }], "deleted", null)).toEqual([]);
  });
  it("preserves unrelated notification links", () => {
    expect(registrationNotificationUrl({ type: "orcamento_enviado", body: "", action_url: "/campaign/example", metadata: {} })).toBe("/campaign/example");
  });
});