import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { fetchAllExact } from "@/lib/campaignPeople";

const STATUS: Record<string, string> = { enviado: "Enviado", declinado: "Declinou", prazo_encerrado: "Prazo encerrado", preenchendo: "Preenchendo", aguardando: "Aguardando" };

export function SuppliersSection({ campaignId }: { campaignId: string }) {
  const q = useQuery({
    queryKey: ["campaign_people_suppliers", campaignId],
    queryFn: () => fetchAllExact<{ id: string; company_name: string; contact_name: string | null; email: string | null; status: string; is_winner: boolean | null; consulted_only: boolean | null }>((f, t) =>
      supabase.from("budget_suppliers").select("id, company_name, contact_name, email, status, is_winner, consulted_only", { count: "exact" })
        .eq("campaign_id", campaignId).order("company_name").order("id").range(f, t) as never),
  });
  return (
    <section aria-label="Fornecedores da cotação" className="space-y-2">
      <h3 className="font-semibold text-foreground">Fornecedores da cotação</h3>
      {q.error ? <p className="text-sm text-destructive">{(q.error as Error).message}</p>
        : q.data && q.data.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum fornecedor convidado</p>
        : <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{q.data?.map((s) => (
          <div key={s.id} className="rounded-lg border border-border bg-card p-3 text-sm">
            <div className="font-medium text-foreground">{s.company_name}</div>
            {(s.contact_name || s.email) && <div className="text-xs text-muted-foreground">{[s.contact_name, s.email].filter(Boolean).join(" · ")}</div>}
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge variant="secondary">{STATUS[s.status] ?? s.status}</Badge>
              {s.is_winner && <Badge>Vencedora</Badge>}
              {s.consulted_only && <Badge variant="outline">Só consulta</Badge>}
            </div>
          </div>))}</div>}
    </section>
  );
}

export function TeamsSection({ campaignId }: { campaignId: string }) {
  const q = useQuery({
    queryKey: ["campaign_people_teams", campaignId],
    queryFn: async () => {
      const teams = await fetchAllExact<{ id: string; name: string; coverage_scope: string | null; coverage_values: string[] | null }>((f, t) =>
        supabase.from("installation_teams").select("id, name, coverage_scope, coverage_values", { count: "exact" })
          .eq("campaign_id", campaignId).order("name").order("id").range(f, t) as never);
      const ids = teams.map((t) => t.id);
      const members = ids.length === 0 ? [] : await fetchAllExact<{ id: string; team_id: string; name: string; is_leader: boolean | null }>((f, t) =>
        supabase.from("installation_team_members").select("id, team_id, name, is_leader", { count: "exact" })
          .in("team_id", ids).order("name").order("id").range(f, t) as never);
      return teams.map((t) => ({ ...t, members: members.filter((m) => m.team_id === t.id) }));
    },
  });
  return (
    <section aria-label="Equipes de instalação" className="space-y-2">
      <h3 className="font-semibold text-foreground">Equipes de instalação</h3>
      {q.error ? <p className="text-sm text-destructive">{(q.error as Error).message}</p>
        : q.data && q.data.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma equipe cadastrada nesta campanha</p>
        : <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{q.data?.map((t) => (
          <div key={t.id} className="rounded-lg border border-border bg-card p-3 text-sm">
            <div className="font-medium text-foreground">{t.name}</div>
            {(t.coverage_scope || t.coverage_values?.length) && <div className="text-xs text-muted-foreground">Cobertura: {[t.coverage_scope, (t.coverage_values ?? []).join(", ")].filter(Boolean).join(" — ")}</div>}
            <div className="mt-1 text-xs">{t.members.length === 0 ? <span className="text-muted-foreground">Sem integrantes</span> : t.members.map((m) => m.name + (m.is_leader ? " (líder)" : "")).join(", ")}</div>
          </div>))}</div>}
    </section>
  );
}
