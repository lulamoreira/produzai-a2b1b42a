import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { effectiveModules, fmtDateTime, fmtDayMonth, moduleLabel, MODULE_LABELS, visibleSources, type ActivityRow, type GrantRow, type ModuleLevel, type PersonRow } from "@/lib/campaignPeople";
import type { PermissionFlags } from "@/hooks/useUserDirectAccess";

export interface PeopleListProps {
  people: PersonRow[]; activity: ActivityRow[]; showSuspended: boolean;
  clientName: string; agencyName: string;
  flags: Map<string, PermissionFlags>; grants: GrantRow[];
  onOpen: (p: PersonRow) => void;
}
const LEVEL_TXT: Record<ModuleLevel, string> = { view: "Ver", edit: "Editar", delete: "Excluir" };

function Cells({ p, ...ctx }: Omit<PeopleListProps, "people" | "onOpen"> & { p: PersonRow }) {
  const srcs = visibleSources(p, ctx.showSuspended);
  const acts = ctx.activity.filter((a) => a.user_id === p.user_id);
  const accessChip = (lvl: string) => lvl === "campanha" ? "Campanha" : lvl === "cliente" ? `Cliente ${ctx.clientName}` : `Agência ${ctx.agencyName}`;
  return {
    person: (
      <div className="flex items-center gap-3 min-w-0">
        <Avatar className="h-9 w-9"><AvatarImage src={p.avatar_url ?? undefined} alt="" /><AvatarFallback>{(p.display_name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">{p.display_name || "Sem nome"}</div>
          {p.nickname && <div className="text-xs text-muted-foreground truncate">{p.nickname}</div>}
          {(p.company || p.job_title) && <div className="text-xs text-muted-foreground truncate">{[p.company, p.job_title].filter(Boolean).join(" · ")}</div>}
        </div>
      </div>
    ),
    role: (
      <div className="flex flex-wrap gap-1">
        {p.global_role && <Badge>{p.global_role === "admin" ? "Admin" : "Master"}</Badge>}
        {[...new Map(srcs.filter((s) => s.category_name).map((s) => [s.category_id, s])).values()].map((s) => (
          <Badge key={s.category_id} variant="outline" style={s.category_color ? { borderColor: s.category_color, color: s.category_color } : undefined}>{s.category_name}</Badge>
        ))}
      </div>
    ),
    access: (
      <div className="flex flex-wrap gap-1">
        {p.global_role && <Badge variant="secondary">Total</Badge>}
        {srcs.map((s, i) => (
          <span key={i} className="flex flex-wrap gap-1">
            <Badge variant="secondary" className={s.suspended ? "opacity-60" : undefined}>{accessChip(s.level)}</Badge>
            {s.can_edit && <Badge variant="outline">Pode editar</Badge>}
            {s.suspended && <Badge variant="outline" className="text-muted-foreground">Suspenso</Badge>}
          </span>
        ))}
        {p.approval_status && p.approval_status !== "approved" && <Badge variant="destructive">Aguardando aprovação</Badge>}
      </div>
    ),
    can: p.global_role ? <Badge>Acesso total</Badge> : (() => {
      const merged = new Map<string, ModuleLevel>();
      const rank = { view: 1, edit: 2, delete: 3 };
      srcs.filter((s) => !s.suspended).forEach((s) => {
        effectiveModules(s.category_id ? ctx.flags.get(s.category_id) ?? null : null, s.category_id, ctx.grants)
          .forEach((lvl, m) => { const c = merged.get(m); if (!c || rank[lvl] > rank[c]) merged.set(m, lvl); });
      });
      if (merged.size === 0) return <Badge variant="outline" className="text-muted-foreground">Sem permissões de módulo</Badge>;
      return <div className="flex flex-wrap gap-1">{MODULE_LABELS.filter(([k]) => merged.has(k)).map(([k, l]) => <Badge key={k} variant="outline">{l}: {LEVEL_TXT[merged.get(k)!]}</Badge>)}</div>;
    })(),
    did: acts.length === 0 ? <span className="text-muted-foreground">Nada registrado</span> : (
      <div className="space-y-0.5 text-xs">{acts.slice(0, 4).map((a) => <div key={a.module}>{moduleLabel(a.module)}: {a.total} ações · último {fmtDayMonth(a.last_at)}</div>)}{acts.length > 4 && <div className="text-muted-foreground">+{acts.length - 4}</div>}</div>
    ),
    seen: p.last_seen_at ? fmtDateTime(p.last_seen_at) : <span className="text-muted-foreground">Nunca entrou</span>,
  };
}

export function PeopleList({ people, onOpen, ...ctx }: PeopleListProps) {
  if (people.length === 0) return <div className="rounded-lg border border-border p-6 text-center text-muted-foreground">Nenhuma pessoa encontrada</div>;
  const rows = people.map((p) => ({ p, c: Cells({ p, ...ctx }) }));
  const portal = ctx.activity.filter((a) => !a.user_id);
  return (
    <section aria-label="Usuários" className="space-y-3">
      <h3 className="font-semibold text-foreground">Usuários</h3>
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>{["Pessoa", "Função", "Acesso por", "Pode fazer", "Fez nesta campanha", "Último acesso"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(({ p, c }) => (
              <tr key={p.user_id} tabIndex={0} onClick={() => onOpen(p)} onKeyDown={(e) => e.key === "Enter" && onOpen(p)}
                className="cursor-pointer border-t border-border align-top hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <td className="p-3">{c.person}</td><td className="p-3">{c.role}</td><td className="p-3">{c.access}</td>
                <td className="p-3">{c.can}</td><td className="p-3">{c.did}</td><td className="p-3 whitespace-nowrap">{c.seen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {rows.map(({ p, c }) => (
          <button key={p.user_id} type="button" onClick={() => onOpen(p)} className="w-full space-y-2 rounded-lg border border-border bg-card p-3 text-left text-sm">
            {c.person}{c.role}{c.access}{c.can}{c.did}
            <div className="text-xs text-muted-foreground">Último acesso: {c.seen}</div>
          </button>
        ))}
      </div>
      {portal.length > 0 && (
        <div className="rounded-lg border border-border p-3 text-xs">
          <div className="mb-1 font-medium text-foreground">Ações pelo portal (sem usuário)</div>
          {portal.map((a, i) => <div key={i}>{a.actor_name || "Anônimo"} — {moduleLabel(a.module)}: {a.total} ações · último {fmtDayMonth(a.last_at)}</div>)}
        </div>
      )}
    </section>
  );
}
