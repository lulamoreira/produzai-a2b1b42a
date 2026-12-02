import { describe, expect, it } from "vitest";
import {
  DEFAULT_USER_FILTERS,
  activeFilterCount,
  countPendingInvites,
  filterUsers,
  inviteForUser,
  searchUsers,
  sortUsers,
  type FilterableUser,
  type InviteSummary,
  type UserFilterState,
} from "./userFilters";

const NOW = new Date("2026-12-02T12:00:00Z").getTime();
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

const user = (overrides: Partial<FilterableUser> = {}): FilterableUser => ({
  user_id: "u-1",
  display_name: "Ana Souza",
  company: "Vimer",
  role: "viewer",
  created_at: ago(1),
  approval_status: "approved",
  email: "ana@vimer.com.br",
  last_seen_at: ago(2),
  ...overrides,
});

const invite = (overrides: Partial<InviteSummary> = {}): InviteSummary => ({
  email: "ana@vimer.com.br",
  createdAt: ago(3),
  usedAt: ago(2),
  expiresAt: ago(-12),
  name: "Ana Souza",
  invitedByName: "Luis",
  ...overrides,
});

const state = (overrides: Partial<UserFilterState> = {}): UserFilterState => ({
  ...DEFAULT_USER_FILTERS,
  ...overrides,
});

describe("filtro de cadastro", () => {
  it("mantém cadastrados nos últimos 7 dias e corta quem passou", () => {
    const recent = user({ user_id: "novo", created_at: ago(2) });
    const older = user({ user_id: "velho", created_at: ago(8) });
    const out = filterUsers([recent, older], state({ registration: "7d" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["novo"]);
  });

  it("usa 30 dias sem cortar quem tem 29", () => {
    const out = filterUsers([user({ created_at: ago(29) })], state({ registration: "30d" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out).toHaveLength(1);
  });

  it("'há mais de 90 dias' só pega os antigos", () => {
    const old = user({ user_id: "antigo", created_at: ago(200) });
    const fresh = user({ user_id: "novo", created_at: ago(10) });
    const out = filterUsers([old, fresh], state({ registration: "older90" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["antigo"]);
  });
});

describe("filtro de convite", () => {
  it("pelo e-mail, acha o convite mais recente do usuário", () => {
    const map = new Map<string, InviteSummary>([["ana@vimer.com.br", invite()]]);
    const found = inviteForUser(user({ email: "  ANA@Vimer.com.br " }), map);
    expect(found?.createdAt).toBe(ago(3));
    expect(inviteForUser(user({ email: null }), map)).toBeNull();
  });

  it("traz só quem foi convidado nos últimos 7 dias", () => {
    const recent = user({ user_id: "convidada-agora", email: "a@x.com" });
    const stale = user({ user_id: "convidada-antiga", email: "b@x.com" });
    const never = user({ user_id: "sem-convite", email: "c@x.com" });
    const map = new Map<string, InviteSummary>([
      ["a@x.com", invite({ email: "a@x.com", createdAt: ago(3) })],
      ["b@x.com", invite({ email: "b@x.com", createdAt: ago(10) })],
    ]);
    const out = filterUsers([recent, stale, never], state({ invitation: "invited7d" }), {
      now: NOW,
      invitesByEmail: map,
    });
    expect(out.map((u) => u.user_id)).toEqual(["convidada-agora"]);
  });

  it("'sem convite' esconde quem tem convite e mantém quem não tem", () => {
    const invited = user({ user_id: "convidada", email: "a@x.com" });
    const direct = user({ user_id: "direto", email: "c@x.com" });
    const map = new Map<string, InviteSummary>([["a@x.com", invite({ email: "a@x.com" })]]);
    const out = filterUsers([invited, direct], state({ invitation: "noInvite" }), {
      now: NOW,
      invitesByEmail: map,
    });
    expect(out.map((u) => u.user_id)).toEqual(["direto"]);
  });
});

describe("filtro de acesso", () => {
  it("'nunca acessaram' só pega quem nunca entrou", () => {
    const never = user({ user_id: "nunca", last_seen_at: null });
    const active = user({ user_id: "ativo", last_seen_at: ago(1) });
    const out = filterUsers([never, active], state({ access: "never" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["nunca"]);
  });

  it("'sem acesso — 30+ dias' corta quem acessou ontem", () => {
    const stale = user({ user_id: "parada", last_seen_at: ago(40) });
    const active = user({ user_id: "ativa", last_seen_at: ago(5) });
    const out = filterUsers([stale, active], state({ access: "stale30d" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["parada"]);
  });
});

describe("situação, categoria e combinação", () => {
  it("filtra por situação de aprovação", () => {
    const pending = user({ user_id: "espera", approval_status: "pending" });
    const approved = user({ user_id: "ok", approval_status: "approved" });
    const out = filterUsers([pending, approved], state({ approval: "pending" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["espera"]);
  });

  it("filtra por categoria", () => {
    const admin = user({ user_id: "a", role: "admin" });
    const viewer = user({ user_id: "v", role: "viewer" });
    const out = filterUsers([admin, viewer], state({ role: "admin" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["a"]);
  });

  it("combina cadastro + situação: só quem passa nos dois", () => {
    const yes = user({ user_id: "sim", created_at: ago(2), approval_status: "pending" });
    const oldPending = user({ user_id: "velho", created_at: ago(60), approval_status: "pending" });
    const freshApproved = user({ user_id: "aprovado", created_at: ago(2), approval_status: "approved" });
    const out = filterUsers([yes, oldPending, freshApproved], state({ registration: "30d", approval: "pending" }), {
      now: NOW,
      invitesByEmail: new Map(),
    });
    expect(out.map((u) => u.user_id)).toEqual(["sim"]);
  });
});

describe("busca, ordenação e contadores", () => {
  it("busca por nome, e-mail e ID", () => {
    const list = [
      user({ user_id: "id-abc", email: "ana@vimer.com.br", display_name: "Ana" }),
      user({ user_id: "id-xyz", email: "bob@vimer.com.br", display_name: "Bob" }),
    ];
    expect(searchUsers(list, "ana@").map((u) => u.user_id)).toEqual(["id-abc"]);
    expect(searchUsers(list, "ID-XYZ").map((u) => u.user_id)).toEqual(["id-xyz"]);
    expect(searchUsers(list, "  ")).toHaveLength(2);
  });

  it("ordena por cadastro do mais recente para o mais antigo", () => {
    const list = [user({ user_id: "antigo", created_at: ago(9) }), user({ user_id: "novo", created_at: ago(1) })];
    expect(sortUsers(list, "created").map((u) => u.user_id)).toEqual(["novo", "antigo"]);
  });

  it("ordena por último acesso, colocando quem nunca entrou por último", () => {
    const list = [
      user({ user_id: "nunca", last_seen_at: null }),
      user({ user_id: "hoje", last_seen_at: ago(1) }),
      user({ user_id: "semana", last_seen_at: ago(6) }),
    ];
    expect(sortUsers(list, "lastSeen").map((u) => u.user_id)).toEqual(["hoje", "semana", "nunca"]);
  });

  it("conta quantos filtros estão ativos", () => {
    expect(activeFilterCount(DEFAULT_USER_FILTERS)).toBe(0);
    expect(activeFilterCount(state({ registration: "7d", access: "never" }))).toBe(2);
  });

  it("conta convites pendentes dentro da janela, ignorando aceitos, vencidos e antigos", () => {
    const map = new Map<string, InviteSummary>([
      ["pendente@x.com", invite({ email: "pendente@x.com", usedAt: null, createdAt: ago(2), expiresAt: ago(-10) })],
      ["aceito@x.com", invite({ email: "aceito@x.com", usedAt: ago(1), createdAt: ago(2), expiresAt: ago(-10) })],
      ["vencido@x.com", invite({ email: "vencido@x.com", usedAt: null, createdAt: ago(2), expiresAt: ago(1) })],
      ["antigo@x.com", invite({ email: "antigo@x.com", usedAt: null, createdAt: ago(45), expiresAt: ago(-10) })],
    ]);
    expect(countPendingInvites(map, NOW, 30)).toBe(1);
  });
});
