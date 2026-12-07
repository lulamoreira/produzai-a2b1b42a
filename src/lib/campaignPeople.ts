/**
 * Pure helpers for the read-only "Pessoas" campaign module.
 * View access reuses modulesFromFlags / v2ModulesFromGrants (same rule as useUserDirectAccess);
 * edit/delete levels only raise a module the person can already view.
 */
import { modulesFromFlags, v2ModulesFromGrants, type PermissionFlags } from "@/hooks/useUserDirectAccess";

export type AccessLevel = "campanha" | "cliente" | "agencia";
export type ModuleLevel = "view" | "edit" | "delete";

export interface PeopleSource {
  level: AccessLevel;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  can_edit: boolean | null;
  suspended: boolean;
  created_at: string | null;
}
export interface PersonRow {
  user_id: string;
  display_name: string | null;
  nickname: string | null;
  company: string | null;
  job_title: string | null;
  phone: string | null;
  avatar_url: string | null;
  approval_status: string | null;
  last_seen_at: string | null;
  first_login_at: string | null;
  global_role: "admin" | "master" | null;
  sources: PeopleSource[];
}
export interface ActivityRow {
  user_id: string | null;
  actor_name: string | null;
  module: string;
  total: number;
  last_at: string;
}
export interface GrantRow { category_id: string; module_key: string; action: string; granted?: boolean | null }

/** Module order/labels identical to the campaign menu. */
export const MODULE_LABELS: Array<[string, string]> = [
  ["scheduling", "Cronograma"], ["installations", "Instalações"], ["loja_a_loja", "Loja a Loja"],
  ["stores", "Lojas"], ["occurrences", "Ocorrências"], ["pieces", "Peças"], ["matrix", "Rateio"],
  ["mockup", "Mockup"], ["budgets", "Cotações"], ["adjustments", "Ajustes"],
];

/** Legacy flag suffix per module (can_edit_<x> / can_delete_<x>). */
const FLAG_SUFFIX: Record<string, string[]> = {
  scheduling: ["schedules"], installations: ["installations"], loja_a_loja: ["loja_a_loja"],
  stores: ["stores", "campaign_stores"], occurrences: ["occurrences", "lal_ocorrencias"],
  pieces: ["pieces"], matrix: ["campaign_stores"],
};

const RANK: Record<ModuleLevel, number> = { view: 1, edit: 2, delete: 3 };

export function effectiveModules(
  flags: PermissionFlags,
  categoryId: string | null,
  grants: GrantRow[],
): Map<string, ModuleLevel> {
  const out = new Map<string, ModuleLevel>();
  const viewSet = new Set<string>();
  grants.filter((g) => g.action === "view" && g.granted !== false).forEach((g) => viewSet.add(`${g.category_id}:${g.module_key}`));
  const viewMods = new Set([...modulesFromFlags(flags), ...v2ModulesFromGrants(viewSet, categoryId)]);
  const raise = (mod: string, lvl: ModuleLevel) => {
    const cur = out.get(mod);
    if (!cur || RANK[lvl] > RANK[cur]) out.set(mod, lvl);
  };
  viewMods.forEach((m) => raise(m, "view"));
  for (const m of viewMods) {
    for (const suf of FLAG_SUFFIX[m] ?? []) {
      if (flags?.[`can_edit_${suf}`]) raise(m, "edit");
      if (flags?.[`can_delete_${suf}`]) raise(m, "delete");
    }
    for (const g of grants) {
      if (g.category_id !== categoryId || g.module_key !== m || g.granted === false) continue;
      if (g.action === "edit") raise(m, "edit");
      if (g.action === "delete") raise(m, "delete");
    }
  }
  return out;
}

export function moduleLabel(key: string): string {
  return MODULE_LABELS.find(([k]) => k === key)?.[1] ?? key;
}

export function sortPeople(list: PersonRow[]): PersonRow[] {
  const roleRank = (p: PersonRow) => (p.global_role === "admin" ? 0 : p.global_role === "master" ? 1 : 2);
  const cat = (p: PersonRow) => p.sources.find((s) => s.category_name)?.category_name ?? "\uffff";
  return [...list].sort((a, b) =>
    roleRank(a) - roleRank(b) ||
    cat(a).localeCompare(cat(b), "pt-BR") ||
    (a.display_name ?? "").localeCompare(b.display_name ?? "", "pt-BR"),
  );
}

/** Visible sources: suspended ones only when asked. People left with no source and no global role are hidden. */
export function visibleSources(p: PersonRow, showSuspended: boolean): PeopleSource[] {
  return p.sources.filter((s) => showSuspended || !s.suspended);
}

/** Format an ISO timestamp as dd/MM/yyyy HH:mm in local time. */
export function fmtDateTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fmtDayMonth(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

type Page<T> = { data: T[] | null; error: unknown; count?: number | null };
/** Sequential exact-count pagination; throws when collected rows differ from the count. */
export async function fetchAllExact<T>(build: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
  const rows: T[] = [];
  let total: number | null = null;
  for (let from = 0; total === null || rows.length < total; from += 1000) {
    const { data, error, count } = await build(from, from + 999);
    if (error) throw error;
    if (total === null) total = count ?? 0;
    const page = data ?? [];
    rows.push(...page);
    if (page.length === 0) break;
  }
  if (rows.length !== total) throw new Error(`Leitura incompleta (${rows.length} de ${total}). Tente novamente.`);
  return rows;
}
