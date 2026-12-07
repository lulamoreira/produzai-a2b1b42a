import { describe, it, expect } from "vitest";
import { buildInviteMessage, INVITE_ACCESS_NOTICE } from "./inviteMessage";

describe("buildInviteMessage", () => {
  it("puts the access notice right after the link", () => {
    const m = buildInviteMessage({ name: "Ana", inviterName: "Lula", joinUrl: "https://produzai.lovable.app/join/x" });
    expect(m).toContain("https://produzai.lovable.app/join/x\n\nIMPORTANTE: Depois de cadastrado, você irá acessar o sistema pelo endereço: https://produzai.lovable.app/");
    expect(m.startsWith("Olá, Ana!")).toBe(true);
  });
  it("uses generic greeting and resend wording", () => {
    const m = buildInviteMessage({ joinUrl: "u", resend: true });
    expect(m.startsWith("Olá!\n\nEstamos reenviando")).toBe(true);
    expect(m).toContain(INVITE_ACCESS_NOTICE);
  });
});
