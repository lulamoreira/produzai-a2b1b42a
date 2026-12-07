/** Read-only "Pessoas" module (Admin/Master only). Nothing here writes data. */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Loader2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchAllExact, sortPeople, visibleSources, type ActivityRow, type GrantRow, type PersonRow } from "@/lib/campaignPeople";
import type { PermissionFlags } from "@/hooks/useUserDirectAccess";
import { PeopleList } from "./people/PeopleList";
import { PersonHistorySheet } from "./people/PersonHistorySheet";
import { SuppliersSection, TeamsSection } from "./people/ExternalSections";

export interface CampaignPeopleTabProps { campaignId: string }

export default function CampaignPeopleTab({ campaignId }: CampaignPeopleTabProps) {
  const [params, setParams] = useSearchParams();
  const q = params.get("pq") ?? "";
  const cat = params.get("pcat") ?? "__all__";
  const showSusp = params.get("psusp") === "1";
  const setParam = (k: string, v: string | null) =>
    setParams((prev) => { const n = new URLSearchParams(prev); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const [openPerson, setOpenPerson] = useState<PersonRow | null>(null);

  const peopleQ = useQuery({
    queryKey: ["campaign_people", campaignId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_campaign_people" as never, { _campaign_id: campaignId } as never);
      if (error) throw error;
      const d = data as unknown as { people: PersonRow[]; activity: ActivityRow[] };
      return { people: d?.people ?? [], activity: d?.activity ?? [] };
    },
  });
  const namesQ = useQuery({
    queryKey: ["campaign_people_names", campaignId],
    queryFn: async () => {
      const { data } = await supabase.from("campaigns").select("clients(name, agencies(name))").eq("id", campaignId).maybeSingle();
      const c = (data as unknown as { clients: { name: string; agencies: { name: string } | null } | null } | null)?.clients;
      return { client: c?.name ?? "", agency: c?.agencies?.name ?? "" };
    },
  });
  const permsQ = useQuery({
    queryKey: ["campaign_people_perms"],
    queryFn: async () => {
      const cats = await fetchAllExact<Record<string, unknown>>((f, t) =>
        supabase.from("permission_categories").select("*", { count: "exact" }).order("name").order("id").range(f, t) as never);
      const grants = await fetchAllExact<GrantRow>((f, t) =>
        supabase.from("permission_grants").select("category_id, module_key, action, granted", { count: "exact" })
          .order("category_id").order("id").range(f, t) as never);
      return { flags: new Map(cats.map((c) => [c.id as string, c as PermissionFlags])), grants };
    },
  });

  const people = peopleQ.data?.people ?? [];
  const categories = useMemo(() => {
    const m = new Map<string, string>();
    people.forEach((p) => p.sources.forEach((s) => s.category_id && s.category_name && m.set(s.category_id, s.category_name)));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [people]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return sortPeople(people.filter((p) => {
      const srcs = visibleSources(p, showSusp);
      if (!p.global_role && srcs.length === 0) return false;
      if (cat !== "__all__" && !srcs.some((s) => s.category_id === cat)) return false;
      if (!term) return true;
      return [p.display_name, p.nickname, p.company].some((v) => v?.toLowerCase().includes(term));
    }));
  }, [people, q, cat, showSusp]);

  const counts = useMemo(() => {
    const active = people.filter((p) => p.global_role || p.sources.some((s) => !s.suspended));
    const has = (lvl: string) => active.filter((p) => p.sources.some((s) => s.level === lvl && !s.suspended)).length;
    return { total: active.length, campanha: has("campanha"), cliente: has("cliente"), agencia: has("agencia"), global: active.filter((p) => p.global_role).length };
  }, [people]);

  if (peopleQ.isLoading || permsQ.isLoading) {
    return <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Carregando" /></div>;
  }
  const err = peopleQ.error || permsQ.error;
  if (err) return <div className="p-6 text-center text-destructive">{(err as Error).message}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Pessoas</h2>
        <p className="text-sm text-muted-foreground">
          {counts.total} pessoas com acesso · {counts.campanha} com acesso direto · {counts.cliente} pelo cliente · {counts.agencia} pela agência · {counts.global} Admin/Master
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setParam("pq", e.target.value || null)} placeholder="Buscar por nome ou empresa" className="pl-9" aria-label="Buscar pessoa" />
        </div>
        <Select value={cat} onValueChange={(v) => setParam("pcat", v === "__all__" ? null : v)}>
          <SelectTrigger className="md:w-56" aria-label="Filtrar por função"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todas as funções</SelectItem>
            {categories.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch id="people-susp" checked={showSusp} onCheckedChange={(v) => setParam("psusp", v ? "1" : null)} />
          <Label htmlFor="people-susp">Mostrar suspensos</Label>
        </div>
      </div>
      <PeopleList
        people={visible} activity={peopleQ.data?.activity ?? []} showSuspended={showSusp}
        clientName={namesQ.data?.client ?? ""} agencyName={namesQ.data?.agency ?? ""}
        flags={permsQ.data!.flags} grants={permsQ.data!.grants} onOpen={setOpenPerson}
      />
      <p className="text-xs text-muted-foreground">
        Histórico por pessoa hoje cobre Cronograma/Agendamento, Instalações e Ocorrências. Alterações em Peças, Rateio e Cotações ainda não registram autor.
      </p>
      <SuppliersSection campaignId={campaignId} />
      <TeamsSection campaignId={campaignId} />
      <PersonHistorySheet campaignId={campaignId} person={openPerson} onClose={() => setOpenPerson(null)} />
    </div>
  );
}
