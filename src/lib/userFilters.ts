/**
 * Filtros puros da tela de Gerenciamento de Usuários.
 *
 * Tudo aqui é determinístico: o "agora" é sempre injetado por quem chama,
 * para que as regras possam ser testadas sem depender do relógio real.
 */

const DAY = 24 * 60 * 60 * 1000;

export type RegistrationFilter = "all" | "7d" | "30d" | "90d" | "older90";
export type InvitationFilter = "all" | "invited" | "invited7d" | "invited30d" | "noInvite";
export type AccessFilter = "all" | "active7d" | "active30d" | "stale30d" | "never";
export type ApprovalFilter = "all" | "pending" | "approved" | "rejected";
export type UserSortField = "name" | "role" | "company" | "created" | "lastSeen";

export interface UserFilterState {
  registration: RegistrationFilter;
  invitation: InvitationFilter;
  access: AccessFilter;
  role: string;
  approval: ApprovalFilter;
}

export const DEFAULT_USER_FILTERS: UserFilterState = {
  registration: "all",
  invitation: "all",
  access: "all",
  role: "all",
  approval: "all",
};

/** Usuário já enriquecido com e-mail (o e-mail não mora em profiles). */
export interface FilterableUser {
  user_id: string;
  display_name: string | null;
  company: string | null;
  role: string;
  created_at: string;
  login_count?: number;
  last_seen_at?: string | null;
  approval_status?: string | null;
  email?: string | null;
}

/** Resumo do convite mais recente de um e-mail. */
export interface InviteSummary {
  email: string;
  createdAt: string;
  usedAt: string | null;
  expiresAt: string;
  name?: string | null;
  invitedByName?: string | null;
}

export function toTime(value?: string | null): number | null {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? null : t;
}

export function matchesRegistration(
  user: FilterableUser,
  filter: RegistrationFilter,
  now: number,
): boolean {
  if (filter === "all") return true;
  const created = toTime(user.created_at);
  if (created === null) return false;
  const age = now - created;
  switch (filter) {
    case "7d":
      return age <= 7 * DAY;
    case "30d":
      return age <= 30 * DAY;
    case "90d":
      return age <= 90 * DAY;
    case "older90":
      return age > 90 * DAY;
    default:
      return true;
  }
}

/** Convite mais recente do e-mail do usuário, ou null quando ele nunca foi convidado. */
export function inviteForUser(
  user: FilterableUser,
  invitesByEmail: Map<string, InviteSummary>,
): InviteSummary | null {
  const email = (user.email || "").trim().toLowerCase();
  if (!email) return null;
  return invitesByEmail.get(email) ?? null;
}

export function matchesInvitation(
  user: FilterableUser,
  filter: InvitationFilter,
  now: number,
  invitesByEmail: Map<string, InviteSummary>,
): boolean {
  if (filter === "all") return true;
  const invite = inviteForUser(user, invitesByEmail);
  if (filter === "noInvite") return invite === null;
  if (!invite) return false;
  if (filter === "invited") return true;
  const created = toTime(invite.createdAt);
  if (created === null) return false;
  const age = now - created;
  return filter === "invited7d" ? age <= 7 * DAY : age <= 30 * DAY;
}

export function matchesAccess(user: FilterableUser, filter: AccessFilter, now: number): boolean {
  if (filter === "all") return true;
  const seen = toTime(user.last_seen_at);
  switch (filter) {
    case "never":
      return seen === null;
    case "active7d":
      return seen !== null && now - seen <= 7 * DAY;
    case "active30d":
      return seen !== null && now - seen <= 30 * DAY;
    case "stale30d":
      return seen !== null && now - seen > 30 * DAY;
    default:
      return true;
  }
}

export function matchesApproval(user: FilterableUser, filter: ApprovalFilter): boolean {
  if (filter === "all") return true;
  return (user.approval_status ?? null) === filter;
}

export function matchesRole(user: FilterableUser, filter: string): boolean {
  return filter === "all" || user.role === filter;
}

export interface FilterContext {
  now: number;
  invitesByEmail: Map<string, InviteSummary>;
}

/** Aplica busca + todos os filtros. Não ordena: ordenação é responsabilidade de sortUsers. */
export function filterUsers<T extends FilterableUser>(
  users: T[],
  state: UserFilterState,
  ctx: FilterContext,
): T[] {
  return users.filter(
    (u) =>
      matchesRegistration(u, state.registration, ctx.now) &&
      matchesInvitation(u, state.invitation, ctx.now, ctx.invitesByEmail) &&
      matchesAccess(u, state.access, ctx.now) &&
      matchesApproval(u, state.approval) &&
      matchesRole(u, state.role),
  );
}

export function searchUsers<T extends FilterableUser>(users: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return users;
  return users.filter(
    (u) =>
      (u.display_name || "").toLowerCase().includes(q) ||
      u.user_id.toLowerCase().includes(q) ||
      (u.company || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q),
  );
}

export function sortUsers<T extends FilterableUser>(users: T[], field: UserSortField): T[] {
  const arr = [...users];
  switch (field) {
    case "role":
      return arr.sort((a, b) => (a.role || "").localeCompare(b.role || "", "pt-BR"));
    case "company":
      return arr.sort((a, b) => (a.company || "").localeCompare(b.company || "", "pt-BR"));
    case "created":
      return arr.sort((a, b) => (toTime(b.created_at) ?? 0) - (toTime(a.created_at) ?? 0));
    case "lastSeen":
      return arr.sort((a, b) => (toTime(b.last_seen_at) ?? 0) - (toTime(a.last_seen_at) ?? 0));
    default:
      return arr.sort((a, b) =>
        (a.display_name || "").toLowerCase().localeCompare((b.display_name || "").toLowerCase(), "pt-BR"),
      );
  }
}

export function activeFilterCount(state: UserFilterState): number {
  return (Object.keys(DEFAULT_USER_FILTERS) as Array<keyof UserFilterState>).filter(
    (key) => state[key] !== "all",
  ).length;
}

/** Convites ainda não aceitos e dentro da validade, enviados nos últimos `days` dias. */
export function countPendingInvites(
  invitesByEmail: Map<string, InviteSummary>,
  now: number,
  days: number,
): number {
  let total = 0;
  for (const invite of invitesByEmail.values()) {
    if (invite.usedAt) continue;
    const expires = toTime(invite.expiresAt);
    const created = toTime(invite.createdAt);
    if (expires === null || expires <= now) continue;
    if (created === null || now - created > days * DAY) continue;
    total += 1;
  }
  return total;
}

export const REGISTRATION_OPTIONS: Array<{ value: RegistrationFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "older90", label: "Há mais de 90 dias" },
];

export const INVITATION_OPTIONS: Array<{ value: InvitationFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "invited", label: "Convidados (todos)" },
  { value: "invited7d", label: "Convidados — 7 dias" },
  { value: "invited30d", label: "Convidados — 30 dias" },
  { value: "noInvite", label: "Sem convite" },
];

export const ACCESS_OPTIONS: Array<{ value: AccessFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "active7d", label: "Acessaram — 7 dias" },
  { value: "active30d", label: "Acessaram — 30 dias" },
  { value: "stale30d", label: "Sem acesso — 30+ dias" },
  { value: "never", label: "Nunca acessaram" },
];

export const APPROVAL_OPTIONS: Array<{ value: ApprovalFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Aguardando aprovação" },
  { value: "approved", label: "Aprovados" },
  { value: "rejected", label: "Recusados" },
];

export const SORT_OPTIONS: Array<{ value: UserSortField; label: string }> = [
  { value: "name", label: "Nome" },
  { value: "role", label: "Categoria" },
  { value: "company", label: "Empresa" },
  { value: "created", label: "Cadastro (recentes)" },
  { value: "lastSeen", label: "Último acesso" },
];
