import { useEffect, useMemo, useRef } from "react";
import { fillNewKitPieceQuantities } from "@/lib/kitNewPieceFillRun";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";
import { toast } from "sonner";
import { isPersistedId } from "@/lib/utils";
import { buildDeliveryOverrideMap, isDeliveryType, type DeliveryType } from "@/lib/deliveryType";

// ─── Types ───────────────────────────────────────────────

export type Client = {
  id: string;
  name: string;
  agency_id: string;
  color: string | null;
  display_order: number;
  custom_field_1_label: string | null;
  custom_field_2_label: string | null;
  custom_field_3_label: string | null;
  custom_field_4_label: string | null;
  custom_field_5_label: string | null;
  custom_field_6_label: string | null;
  custom_field_7_label: string | null;
  custom_field_8_label: string | null;
  custom_field_9_label: string | null;
  custom_field_10_label: string | null;
  custom_field_11_label: string | null;
  custom_field_12_label: string | null;
  custom_field_13_label: string | null;
  custom_field_14_label: string | null;
  custom_field_15_label: string | null;
  custom_field_16_label: string | null;
  custom_field_17_label: string | null;
  custom_field_18_label: string | null;
  custom_field_19_label: string | null;
  custom_field_20_label: string | null;
  country_code: string | null;
  currency_code: string | null;
  created_at: string;
};

export type Campaign = {
  id: string;
  client_id: string;
  name: string;
  color: string | null;
  display_order: number;
  cover_images?: Array<{ url: string; timestamp: string }>;
  is_active: boolean;
  parent_campaign_id: string | null;
  root_campaign_id: string | null;
  origin_label: string | null;
  created_at: string;
};

export type ClientStore = {
  id: string;
  client_id: string;
  name: string;
  nickname: string | null;
  city: string | null;
  state: string | null;
  cnpj: string | null;
  state_registration: string | null;
  zip_code: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  phone: string | null;
  manager_name: string | null;
  store_model: string | null;
  country: string | null;
  store_code: string | null;
  email: string | null;
  custom_field_1: string | null;
  custom_field_2: string | null;
  custom_field_3: string | null;
  custom_field_4: string | null;
  custom_field_5: string | null;
  custom_field_6: string | null;
  custom_field_7: string | null;
  custom_field_8: string | null;
  custom_field_9: string | null;
  custom_field_10: string | null;
  custom_field_11: string | null;
  custom_field_12: string | null;
  custom_field_13: string | null;
  custom_field_14: string | null;
  custom_field_15: string | null;
  custom_field_16: string | null;
  custom_field_17: string | null;
  custom_field_18: string | null;
  custom_field_19: string | null;
  custom_field_20: string | null;
  observations: string | null;
  auto_distribute: boolean;
  show_in_scheduling: boolean;
  tipo_entrega: DeliveryType;
  active: boolean | null;
  created_at: string;
};

export type CampaignPiece = {
  id: string;
  campaign_id: string;
  code: number;
  category: string;
  name: string;
  size: string;
  store_category: string | null;
  sub_location: string | null;
  image_url: string | null;
  image_thumb_url?: string | null;
  image_report_url?: string | null;
  image_full_url?: string | null;
  image_hash?: string | null;
  specification: string;
  installation_instructions: string;
  kit_only: boolean;
  is_mockup: boolean;
  display_order: number;
  created_at: string;
  custom_field_1?: string | null;
  custom_field_2?: string | null;
  custom_field_3?: string | null;
  custom_field_4?: string | null;
  custom_field_5?: string | null;
};

export type CampaignKit = {
  id: string;
  campaign_id: string;
  name: string;
  code: number;
  display_order: number;
  image_url: string | null;
  is_mockup: boolean;
  category: string | null;
  sub_location: string | null;
  created_at: string;
};

export type CampaignKitPiece = {
  id: string;
  kit_id: string;
  piece_id: string;
  quantity: number;
  display_order: number;
  created_at: string;
};

export type CampaignStorePiece = {
  id: string;
  campaign_id: string;
  store_id: string;
  piece_id: string;
  quantity: number;
};

export type UserClientAccess = {
  id: string;
  user_id: string;
  client_id: string;
  can_edit: boolean;
  category_id: string | null;
  suspended: boolean;
  created_at: string;
};

// ─── Clients ─────────────────────────────────────────────

export function useClients(agencyId?: string) {
  return useQuery({
    queryKey: ["clients", agencyId],
    queryFn: async () => {
      let query = supabase.from("clients").select("*").order("display_order").order("name");
      if (agencyId) query = query.eq("agency_id", agencyId);
      const { data, error } = await query;
      if (error) throw error;
      return data as Client[];
    },
  });
}

export function useClient(clientId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["clients", clientId],
    queryFn: async () => {
      if (!clientId) return null;
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("id", clientId)
        .single();
      if (error) throw error;
      return data as Client;
    },
    enabled: !!clientId,
  });

  // Realtime: refresh when this client row changes (e.g. custom field labels updated in another tab)
  useEffect(() => {
    if (!clientId) return;
    const channel = supabase
      .channel(`client-rt-${clientId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "clients", filter: `id=eq.${clientId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["clients", clientId] });
          qc.invalidateQueries({ queryKey: ["clients"] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [clientId, qc]);

  return query;
}

export function useAddClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (client: { name: string; agency_id: string } & Partial<Pick<Client,
      "custom_field_1_label" | "custom_field_2_label" | "custom_field_3_label" | "custom_field_4_label" | "custom_field_5_label" |
      "custom_field_6_label" | "custom_field_7_label" | "custom_field_8_label" | "custom_field_9_label" | "custom_field_10_label" |
      "custom_field_11_label" | "custom_field_12_label" | "custom_field_13_label" | "custom_field_14_label" | "custom_field_15_label" |
      "custom_field_16_label" | "custom_field_17_label" | "custom_field_18_label" | "custom_field_19_label" | "custom_field_20_label"
    >>) => {
      const { data, error } = await supabase.from("clients").insert(client).select().single();
      if (error) throw error;
      return data as Client;
    },
    onMutate: async (newClient) => {
      await qc.cancelQueries({ queryKey: ["clients", newClient.agency_id] });
      const prev = qc.getQueryData<Client[]>(["clients", newClient.agency_id]);
      const optimisticId = `optimistic-${Date.now()}`;
      const optimistic: Client = {
        id: optimisticId,
        name: newClient.name,
        agency_id: newClient.agency_id,
        color: null,
        display_order: 999,
        custom_field_1_label: newClient.custom_field_1_label || null,
        custom_field_2_label: newClient.custom_field_2_label || null,
        custom_field_3_label: newClient.custom_field_3_label || null,
        custom_field_4_label: newClient.custom_field_4_label || null,
        custom_field_5_label: newClient.custom_field_5_label || null,
        custom_field_6_label: newClient.custom_field_6_label || null,
        custom_field_7_label: newClient.custom_field_7_label || null,
        custom_field_8_label: newClient.custom_field_8_label || null,
        custom_field_9_label: newClient.custom_field_9_label || null,
        custom_field_10_label: newClient.custom_field_10_label || null,
        custom_field_11_label: newClient.custom_field_11_label || null,
        custom_field_12_label: newClient.custom_field_12_label || null,
        custom_field_13_label: newClient.custom_field_13_label || null,
        custom_field_14_label: newClient.custom_field_14_label || null,
        custom_field_15_label: newClient.custom_field_15_label || null,
        custom_field_16_label: newClient.custom_field_16_label || null,
        custom_field_17_label: newClient.custom_field_17_label || null,
        custom_field_18_label: newClient.custom_field_18_label || null,
        custom_field_19_label: newClient.custom_field_19_label || null,
        custom_field_20_label: newClient.custom_field_20_label || null,
        country_code: null,
        currency_code: null,
        created_at: new Date().toISOString(),
      };
      qc.setQueryData<Client[]>(["clients", newClient.agency_id], (old) => [...(old || []), optimistic]);
      return { prev, agencyId: newClient.agency_id, optimisticId };
    },
    onError: (e, _, ctx) => {
      if (ctx) qc.setQueryData(["clients", ctx.agencyId], ctx.prev);
      toast.error("Erro: " + e.message);
    },
    onSettled: (_, __, vars) => { qc.invalidateQueries({ queryKey: ["clients", vars.agency_id] }); },
    onSuccess: (data, vars, ctx) => {
      if (data && ctx?.optimisticId) {
        qc.setQueryData<Client[]>(["clients", vars.agency_id], (old) =>
          (old || []).map((row) => (row.id === ctx.optimisticId ? data : row))
        );
      }
      toast.success("Cliente criado!");
    },
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Client> & { id: string }) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      const { error } = await supabase.from("clients").update(data).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, ...data }) => {
      qc.setQueriesData<Client[]>({ queryKey: ["clients"] }, (old) =>
        old && Array.isArray(old) ? old.map((c) => c.id === id ? { ...c, ...data } : c) : old
      );
      // Also update single client query
      qc.setQueryData<Client | null>(["clients", id], (old) =>
        old ? { ...old, ...data } : old
      );
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["clients"] }); },
    onError: (e) => { toast.error("Erro: " + e.message); qc.invalidateQueries({ queryKey: ["clients"] }); },
  });
}

export function useReorderClients() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: { id: string; display_order: number }[]) => {
      for (const item of items) {
        const { error } = await supabase.from("clients").update({ display_order: item.display_order }).eq("id", item.id);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clients"] }); },
    onError: (e) => toast.error("Erro ao reordenar: " + e.message),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      const { error } = await supabase.from("clients").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onMutate: async (id) => {
      // Optimistically remove from all client queries
      qc.setQueriesData<Client[]>({ queryKey: ["clients"] }, (old) =>
        old && Array.isArray(old) ? old.filter((c) => c.id !== id) : old
      );
    },
    onSuccess: () => { toast.success("Cliente removido!"); },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["clients"] }); },
    onError: (e) => { toast.error("Erro: " + e.message); qc.invalidateQueries({ queryKey: ["clients"] }); },
  });
}

// ─── Campaigns ───────────────────────────────────────────

export function useCampaigns(clientId: string | undefined) {
  return useQuery({
    queryKey: ["campaigns", clientId],
    queryFn: async () => {
      if (!clientId) return [];
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("client_id", clientId)
        .order("display_order").order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Campaign[];
    },
    enabled: !!clientId,
  });
}

export function useCampaign(campaignId: string | undefined) {
  return useQuery({
    queryKey: ["campaign", campaignId],
    queryFn: async () => {
      if (!campaignId) return null;
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("id", campaignId)
        .single();
      if (error) throw error;
      return data as unknown as Campaign;
    },
    enabled: !!campaignId,
  });
}

export function useAddCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (campaign: { client_id: string; name: string }) => {
      const { data, error } = await supabase.from("campaigns").insert(campaign).select().single();
      if (error) throw error;
      return data as unknown as Campaign;
    },
    onMutate: async (newCampaign) => {
      await qc.cancelQueries({ queryKey: ["campaigns", newCampaign.client_id] });
      const prev = qc.getQueryData<Campaign[]>(["campaigns", newCampaign.client_id]);
      const optimisticId = `optimistic-${Date.now()}`;
      const optimistic: Campaign = {
        id: optimisticId,
        client_id: newCampaign.client_id,
        name: newCampaign.name,
        color: null,
        display_order: 999,
        is_active: true,
        parent_campaign_id: null,
        root_campaign_id: null,
        origin_label: null,
        created_at: new Date().toISOString(),
      };
      qc.setQueryData<Campaign[]>(["campaigns", newCampaign.client_id], (old) => [...(old || []), optimistic]);
      return { prev, clientId: newCampaign.client_id, optimisticId };
    },
    onError: (e, _, ctx) => {
      if (ctx) qc.setQueryData(["campaigns", ctx.clientId], ctx.prev);
      toast.error("Erro: " + e.message);
    },
    onSettled: (_, __, vars) => { qc.invalidateQueries({ queryKey: ["campaigns", vars.client_id] }); },
    onSuccess: (data, vars, ctx) => {
      if (data && ctx?.optimisticId) {
        qc.setQueryData<Campaign[]>(["campaigns", vars.client_id], (old) =>
          (old || []).map((row) => (row.id === ctx.optimisticId ? data : row))
        );
      }
      toast.success("Campanha criada!");
    },
  });
}

export function useUpdateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Record<string, any>) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      const { error } = await supabase.from("campaigns").update(data).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, ...data }) => {
      qc.setQueriesData<Campaign[]>({ queryKey: ["campaigns"] }, (old) =>
        old ? old.map((c) => c.id === id ? { ...c, ...data } : c) : old
      );
      qc.setQueryData<Campaign | undefined>(["campaign", id], (old) =>
        old ? { ...old, ...data } : old
      );
      qc.setQueriesData<any[]>({ queryKey: ["sidebar-client-campaigns"] }, (old) =>
        old ? old.map((c: any) => c.id === id ? { ...c, ...data } : c) : old
      );
    },
    onSettled: (_, __, vars) => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["campaign", vars.id] });
      qc.invalidateQueries({ queryKey: ["sidebar-client-campaigns"] });
      qc.invalidateQueries({ queryKey: ["campaign-favorites"] });
      qc.invalidateQueries({ queryKey: ["my-campaigns"] });
    },
    onError: (e) => { toast.error("Erro: " + e.message); qc.invalidateQueries({ queryKey: ["campaigns"] }); },
  });
}

export function useReorderCampaigns() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: { id: string; display_order: number }[]) => {
      for (const item of items) {
        const { error } = await supabase.from("campaigns").update({ display_order: item.display_order }).eq("id", item.id);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaigns"] }); },
    onError: (e) => toast.error("Erro ao reordenar: " + e.message),
  });
}

export function useDeleteCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      const { error } = await supabase.from("campaigns").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["campaigns"] });
      await qc.cancelQueries({ queryKey: ["sidebar-client-campaigns"] });
      await qc.cancelQueries({ queryKey: ["user_direct_access"] });

      qc.setQueriesData<Campaign[]>({ queryKey: ["campaigns"] }, (old) =>
        old ? old.filter((c) => c.id !== id) : old
      );
      // Optimistically remove from sidebar caches so it disappears instantly
      qc.setQueriesData<any[]>({ queryKey: ["sidebar-client-campaigns"] }, (old) =>
        Array.isArray(old) ? old.filter((c) => c.id !== id) : old
      );
      qc.setQueriesData<any>({ queryKey: ["user_direct_access"] }, (old) =>
        Array.isArray(old) ? old.filter((c: any) => c.campaignId !== id) : old
      );
    },
    onSuccess: () => toast.success("Campanha removida!"),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["sidebar-client-campaigns"] });
      qc.invalidateQueries({ queryKey: ["user_direct_access"] });
    },
    onError: (e) => {
      toast.error("Erro: " + e.message);
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["sidebar-client-campaigns"] });
      qc.invalidateQueries({ queryKey: ["user_direct_access"] });
    },
  });
}

// ─── Client Stores ───────────────────────────────────────

export function useClientStores(clientId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["client_stores", clientId],
    queryFn: async () => {
      if (!clientId) return [];
      return await supabasePaginate<ClientStore>((from, to) =>
        supabase
          .from("client_stores")
          .select("*", { count: "exact" })
          .eq("client_id", clientId)
          .order("name")
          .range(from, to) as any
      );
    },
    enabled: !!clientId,
  });

  // Realtime: refresh when any store of this client changes (insert/update/delete from any tab)
  useEffect(() => {
    if (!clientId) return;
    const channel = supabase
      .channel(`client-stores-rt-${clientId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "client_stores", filter: `client_id=eq.${clientId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["client_stores", clientId] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [clientId, qc]);

  return query;
}

export function useAddClientStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (store: Partial<ClientStore> & { client_id: string; name: string }) => {
      const { data, error } = await supabase.from("client_stores").insert(store).select().single();
      if (error) throw error;
      return data as ClientStore;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["client_stores"] }); toast.success("Loja adicionada!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useImportClientStores() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (stores: Array<Partial<ClientStore> & { client_id: string; name: string }>) => {
      const { error } = await supabase.from("client_stores").insert(stores);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["client_stores"] }); toast.success("Lojas importadas!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateClientStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<ClientStore> & { id: string }) => {
      const { error } = await supabase.from("client_stores").update(data).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, ...data }) => {
      // Optimistically update store in all queries
      qc.setQueriesData<ClientStore[]>({ queryKey: ["client_stores"] }, (old) =>
        old ? old.map((s) => s.id === id ? { ...s, ...data } : s) : old
      );
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["client_stores"] }); },
    onError: (e) => { toast.error("Erro: " + e.message); qc.invalidateQueries({ queryKey: ["client_stores"] }); },
  });
}

export function useDeleteClientStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_stores").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["client_stores"] }); toast.success("Loja removida!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

// ─── Campaign Pieces ─────────────────────────────────────

export function useCampaignPieces(campaignId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["campaign_pieces", campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      return await supabasePaginate<CampaignPiece>((from, to) =>
        supabase
          .from("campaign_pieces")
          .select("*", { count: "exact" })
          .eq("campaign_id", campaignId)
          .eq("is_deleted", false)
          .order("display_order")
          .range(from, to) as any
      );
    },
    enabled: !!campaignId,
  });

  useEffect(() => {
    if (!campaignId) return;
    const channel = supabase
      .channel(`campaign-pieces-rt-${campaignId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_pieces", filter: `campaign_id=eq.${campaignId}` },
        () => qc.invalidateQueries({ queryKey: ["campaign_pieces", campaignId] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [campaignId, qc]);

  return query;
}

export function useAddCampaignPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (piece: { campaign_id: string; code: number; category: string; name: string; size: string; store_category?: string; sub_location?: string; image_url?: string; specification?: string; installation_instructions?: string; kit_only?: boolean; is_mockup?: boolean; display_order?: number }) => {
      // Pieces live in the [0, 9999] display_order namespace to avoid collisions with kits (>= 10000).
      let resolvedOrder = piece.display_order;
      if (resolvedOrder === undefined || resolvedOrder === null) {
        const { data: maxRow } = await supabase
          .from("campaign_pieces")
          .select("display_order")
          .eq("campaign_id", piece.campaign_id)
          .lt("display_order", 10000)
          .order("display_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        resolvedOrder = (maxRow?.display_order ?? -1) + 1;
      }
      const { client_id, ...insertData } = piece as any;
      const { data, error } = await supabase
        .from("campaign_pieces")
        .insert({ 
          ...insertData, 
          display_order: resolvedOrder, 
          is_deleted: false 
        })
        .select()
        .single();
      if (error) throw error;
      return data as CampaignPiece;
    },
    onMutate: async (newPiece) => {
      await qc.cancelQueries({ queryKey: ["campaign_pieces", newPiece.campaign_id] });
      const prev = qc.getQueryData<CampaignPiece[]>(["campaign_pieces", newPiece.campaign_id]);
      const optimisticId = `optimistic-${Date.now()}`;
      const optimistic: CampaignPiece = {
        id: optimisticId,
        campaign_id: newPiece.campaign_id,
        code: newPiece.code,
        category: newPiece.category,
        name: newPiece.name,
        size: newPiece.size,
        store_category: newPiece.store_category || null,
        sub_location: null,
        image_url: newPiece.image_url || null,
        specification: newPiece.specification || "",
        installation_instructions: newPiece.installation_instructions || "",
        kit_only: newPiece.kit_only || false,
        is_mockup: newPiece.is_mockup || false,
        display_order: newPiece.display_order || 999,
        created_at: new Date().toISOString(),
      };
      qc.setQueryData<CampaignPiece[]>(["campaign_pieces", newPiece.campaign_id], (old) => [...(old || []), optimistic]);
      return { prev, campaignId: newPiece.campaign_id, optimisticId };
    },
    onError: (e, _, ctx) => {
      if (ctx) qc.setQueryData(["campaign_pieces", ctx.campaignId], ctx.prev);
      toast.error("Erro: " + e.message);
    },
    onSettled: (_, __, vars) => { qc.invalidateQueries({ queryKey: ["campaign_pieces", vars.campaign_id] }); },
    onSuccess: (data, vars, ctx) => {
      if (data && ctx?.optimisticId) {
        qc.setQueryData<CampaignPiece[]>(["campaign_pieces", vars.campaign_id], (old) =>
          (old || []).map((row) => (row.id === ctx.optimisticId ? data : row))
        );
      }
      toast.success("Peça adicionada!");
    },
  });
}

export function useUpdateCampaignPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<CampaignPiece> & { id: string }) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      const { client_id, ...updateData } = data as any;
      const { error } = await supabase.from("campaign_pieces").update(updateData).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, ...data }) => {
      qc.setQueriesData<CampaignPiece[]>({ queryKey: ["campaign_pieces"] }, (old) =>
        old ? old.map((p) => p.id === id ? { ...p, ...data } : p) : old
      );
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["campaign_pieces"] }); },
    onSuccess: () => toast.success("Peça atualizada!"),
    onError: (e) => { toast.error("Erro: " + e.message); qc.invalidateQueries({ queryKey: ["campaign_pieces"] }); },
  });
}

export function useUpdateCampaignPieceImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pieceId,
      imageUrl,
      variants,
    }: {
      pieceId: string;
      imageUrl: string | null;
      variants?: {
        image_thumb_url: string | null;
        image_report_url: string | null;
        image_full_url: string | null;
        image_hash: string | null;
      };
    }) => {
      const payload: Record<string, string | null> = { image_url: imageUrl };
      if (variants) {
        payload.image_thumb_url = variants.image_thumb_url;
        payload.image_report_url = variants.image_report_url;
        payload.image_full_url = variants.image_full_url;
        payload.image_hash = variants.image_hash;
      } else if (imageUrl === null) {
        // Removing the image — clear all variant fields too
        payload.image_thumb_url = null;
        payload.image_report_url = null;
        payload.image_full_url = null;
        payload.image_hash = null;
      }
      const { error } = await supabase.from("campaign_pieces").update(payload).eq("id", pieceId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_pieces"] }); toast.success("Imagem atualizada!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteCampaignPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!isPersistedId(id)) throw new Error("Este registro ainda está sendo salvo. Aguarde 1 segundo e tente novamente.");
      // Check if any approved budget references this piece
      const { data: approvedRef } = await supabase
        .from("budget_prices")
        .select("id, budget_suppliers!inner(negotiation_status)")
        .eq("piece_id", id)
        .eq("budget_suppliers.negotiation_status", "approved")
        .limit(1);

      const hasApproved = (approvedRef?.length ?? 0) > 0;

      if (hasApproved) {
        const { error } = await supabase
          .from("campaign_pieces")
          .update({ is_deleted: true, deleted_at: new Date().toISOString() } as never)
          .eq("id", id);
        if (error) throw error;
        return { softDelete: true };
      }

      const { error } = await supabase.from("campaign_pieces").delete().eq("id", id);
      if (error) throw error;
      return { softDelete: false };
    },
    onMutate: async (id) => {
      qc.setQueriesData<CampaignPiece[]>({ queryKey: ["campaign_pieces"] }, (old) =>
        old ? old.filter((p) => p.id !== id) : old
      );
      qc.setQueriesData<CampaignKitPiece[]>({ queryKey: ["campaign_kit_pieces"] }, (old) =>
        old ? old.filter((kp) => kp.piece_id !== id) : old
      );
    },
    onSuccess: (res) => {
      if (res?.softDelete) {
        toast.success("Peça arquivada (mantida no histórico de cotação aprovada).");
      } else {
        toast.success("Peça removida!");
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["campaign_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_store_pieces"] });
    },
    onError: (e) => {
      toast.error("Erro: " + e.message);
      qc.invalidateQueries({ queryKey: ["campaign_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] });
    },
  });
}

// ─── Campaign Store Pieces ───────────────────────────────

export function useCampaignStorePieces(campaignId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["campaign_store_pieces", campaignId],
    queryFn: async () => {
      if (!campaignId) return [] as CampaignStorePiece[];
      return supabasePaginate<CampaignStorePiece>((from, to) =>
        supabase
          .from("campaign_store_pieces")
          .select("*", { count: "exact" })
          .eq("campaign_id", campaignId)
          .order("id", { ascending: true })
          .range(from, to) as any
      );
    },
    enabled: !!campaignId,
  });

  useEffect(() => {
    if (!campaignId) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        qc.invalidateQueries({ queryKey: ["campaign_store_pieces", campaignId] });
      }, 150);
    };
    const channel = supabase
      .channel(`campaign-store-pieces-rt-${campaignId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_store_pieces", filter: `campaign_id=eq.${campaignId}` },
        schedule
      )
      .subscribe();
    return () => { if (timer) clearTimeout(timer); supabase.removeChannel(channel); };
  }, [campaignId, qc]);


  return query;
}

export function useUpdateCampaignStorePiece() {
  const qc = useQueryClient();
  // Tracks the most recently started mutation. We use this to skip invalidation
  // for stale mutations whose newer sibling is still in-flight — preventing the
  // race where a slow refetch overwrites a fresher optimistic update and the
  // value visually "disappears" right after the user clicks the next cell.
  const lastMutationRef = useRef(0);

  return useMutation({
    mutationFn: async ({ campaignId, storeId, pieceId, quantity }: { campaignId: string; storeId: string; pieceId: string; quantity: number }) => {
      const normalizedQty = Math.max(0, quantity);

      if (normalizedQty === 0) {
        const { error } = await supabase
          .from("campaign_store_pieces")
          .delete()
          .eq("campaign_id", campaignId)
          .eq("store_id", storeId)
          .eq("piece_id", pieceId);
        if (error) throw error;
        return;
      }

      const { error } = await supabase
        .from("campaign_store_pieces")
        .upsert(
          { campaign_id: campaignId, store_id: storeId, piece_id: pieceId, quantity: normalizedQty },
          { onConflict: "campaign_id,store_id,piece_id" }
        );
      if (error) throw error;
    },
    onMutate: async ({ campaignId, storeId, pieceId, quantity }) => {
      // Stamp this mutation; onSettled will compare against this snapshot.
      lastMutationRef.current = Date.now();
      const mutationTime = lastMutationRef.current;

      const queryKey = ["campaign_store_pieces", campaignId] as const;
      await qc.cancelQueries({ queryKey });

      const previous = qc.getQueryData<CampaignStorePiece[]>(queryKey) ?? [];
      const next = [...previous];
      const index = next.findIndex(
        (row) => row.campaign_id === campaignId && row.store_id === storeId && row.piece_id === pieceId
      );

      if (quantity <= 0) {
        if (index >= 0) next.splice(index, 1);
      } else if (index >= 0) {
        next[index] = { ...next[index], quantity };
      } else {
        next.push({
          id: `optimistic-${campaignId}-${storeId}-${pieceId}`,
          campaign_id: campaignId,
          store_id: storeId,
          piece_id: pieceId,
          quantity,
        });
      }

      qc.setQueryData(queryKey, next);
      return { queryKey, previous, mutationTime };
    },
    onError: (e, _vars, context) => {
      if (context?.queryKey && context?.previous) {
        qc.setQueryData(context.queryKey, context.previous);
      }
      toast.error("Erro: " + e.message);
    },
    // Realtime subscription (debounced 150 ms) handles refetch authoritatively.
    // Fallback only fires after 2 s if no newer mutation has run since — covers
    // the rare case where realtime drops a message.
    onSettled: (_data, _error, vars, context) => {
      const mutationTime = context?.mutationTime ?? 0;
      setTimeout(() => {
        if (lastMutationRef.current === mutationTime) {
          qc.invalidateQueries({ queryKey: ["campaign_store_pieces", vars.campaignId] });
        }
      }, 2000);
    },
  });
}


// Bulk update for a single (storeId, [pieceId, quantity]) batch — used by kit
// cells where editing one cell maps to N component-piece writes. Performs ONE
// optimistic setQueryData covering all writes, runs all DB calls in parallel
// WITHOUT per-mutation invalidations, then issues ONE final invalidate when
// every write has settled. This eliminates the race where partial refetches
// would render stale Math.min(...) over kit components and make the value
// "disappear" for stores like Jardim Sul, Leblon and Outlet Premium Itupeva
// whose only editable cells are kits.
export function useBulkUpdateCampaignStorePieces() {
  const qc = useQueryClient();
  // Same anti-race guard as useUpdateCampaignStorePiece — if a newer batch
  // starts before this one's invalidation timer fires, skip it and let the
  // newer batch own the final refetch.
  const lastMutationRef = useRef(0);

  return useMutation({
    mutationFn: async ({
      campaignId,
      storeId,
      updates,
    }: {
      campaignId: string;
      storeId: string;
      updates: Array<{ pieceId: string; quantity: number }>;
    }) => {
      const deletes: string[] = [];
      const upserts: Array<{ campaign_id: string; store_id: string; piece_id: string; quantity: number }> = [];
      for (const { pieceId, quantity } of updates) {
        const normalizedQty = Math.max(0, quantity);
        if (normalizedQty === 0) {
          deletes.push(pieceId);
        } else {
          upserts.push({ campaign_id: campaignId, store_id: storeId, piece_id: pieceId, quantity: normalizedQty });
        }
      }

      await Promise.all([
        deletes.length > 0
          ? supabase
              .from("campaign_store_pieces")
              .delete()
              .eq("campaign_id", campaignId)
              .eq("store_id", storeId)
              .in("piece_id", deletes)
              .then(({ error }) => { if (error) throw error; })
          : Promise.resolve(),
        upserts.length > 0
          ? supabase
              .from("campaign_store_pieces")
              .upsert(upserts, { onConflict: "campaign_id,store_id,piece_id" })
              .then(({ error }) => { if (error) throw error; })
          : Promise.resolve(),
      ]);
    },
    onMutate: async ({ campaignId, storeId, updates }) => {
      lastMutationRef.current = Date.now();
      const mutationTime = lastMutationRef.current;

      const queryKey = ["campaign_store_pieces", campaignId] as const;
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<CampaignStorePiece[]>(queryKey) ?? [];
      const next = [...previous];

      for (const { pieceId, quantity } of updates) {
        const idx = next.findIndex(
          (row) => row.campaign_id === campaignId && row.store_id === storeId && row.piece_id === pieceId
        );
        if (quantity <= 0) {
          if (idx >= 0) next.splice(idx, 1);
        } else if (idx >= 0) {
          next[idx] = { ...next[idx], quantity };
        } else {
          next.push({
            id: `optimistic-${campaignId}-${storeId}-${pieceId}`,
            campaign_id: campaignId,
            store_id: storeId,
            piece_id: pieceId,
            quantity,
          });
        }
      }

      qc.setQueryData(queryKey, next);
      return { queryKey, previous, mutationTime };
    },
    onError: (e, _vars, context) => {
      if (context?.queryKey && context?.previous) {
        qc.setQueryData(context.queryKey, context.previous);
      }
      toast.error("Erro: " + (e as Error).message);
    },
    // Realtime (debounced) handles refetch authoritatively. The 2 s timer is
    // only a fallback for the rare case where a realtime event is dropped.
    onSettled: (_data, _error, vars, context) => {
      const mutationTime = context?.mutationTime ?? 0;
      setTimeout(() => {
        if (lastMutationRef.current === mutationTime) {
          qc.invalidateQueries({ queryKey: ["campaign_store_pieces", vars.campaignId] });
        }
      }, 2000);
    },
  });
}



// ─── User Client Access ──────────────────────────────────

export function useUserClientAccess(clientId?: string) {
  return useQuery({
    queryKey: ["user_client_access", clientId],
    queryFn: async () => {
      let query = supabase.from("user_client_access").select("*");
      if (clientId) query = query.eq("client_id", clientId);
      const { data, error } = await query;
      if (error) throw error;
      return data as UserClientAccess[];
    },
  });
}

export function useAddUserClientAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (access: { user_id: string; client_id: string; can_edit: boolean; category_id?: string }) => {
      const { error } = await supabase.from("user_client_access").insert(access);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user_client_access"] }); toast.success("Acesso concedido!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateUserClientAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, can_edit, category_id, suspended }: { id: string; can_edit: boolean; category_id?: string; suspended?: boolean }) => {
      const updateData: any = { can_edit };
      if (category_id !== undefined) updateData.category_id = category_id;
      if (suspended !== undefined) updateData.suspended = suspended;
      const { error } = await supabase.from("user_client_access").update(updateData).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user_client_access"] }); toast.success("Permissão atualizada!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteUserClientAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_client_access").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user_client_access"] }); toast.success("Acesso removido!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

// ─── Campaign Piece Locations ────────────────────────────

export type CampaignPieceLocation = {
  id: string;
  campaign_id: string;
  name: string;
  created_at: string;
};

export type CampaignPieceSubLocation = {
  id: string;
  campaign_id: string;
  location_id: string;
  name: string;
  created_at: string;
};

export function useCampaignPieceLocations(campaignId: string | undefined) {
  return useQuery({
    queryKey: ["campaign_piece_locations", campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      const { data, error } = await supabase
        .from("campaign_piece_locations")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("name");
      if (error) throw error;
      return data as CampaignPieceLocation[];
    },
    enabled: !!campaignId,
  });
}

export function useCampaignPieceSubLocations(campaignId: string | undefined) {
  return useQuery({
    queryKey: ["campaign_piece_sub_locations", campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      const { data, error } = await supabase
        .from("campaign_piece_sub_locations")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("name");
      if (error) throw error;
      return data as CampaignPieceSubLocation[];
    },
    enabled: !!campaignId,
  });
}

export function useAddCampaignPieceLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (location: { campaign_id: string; name: string }) => {
      const { data, error } = await supabase.from("campaign_piece_locations").insert(location).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_piece_locations"] });
      toast.success("Localização adicionada!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateCampaignPieceLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from("campaign_piece_locations").update({ name }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_piece_locations"] });
      toast.success("Nome atualizado!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteCampaignPieceLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campaign_piece_locations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_piece_locations"] }); toast.success("Localização removida!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useAddCampaignPieceSubLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sub: { campaign_id: string; location_id: string; name: string }) => {
      const { data, error } = await supabase.from("campaign_piece_sub_locations").insert(sub).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_piece_sub_locations"] });
      toast.success("Sub-localização criada!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateCampaignPieceSubLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from("campaign_piece_sub_locations").update({ name }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_piece_sub_locations"] });
      toast.success("Nome atualizado!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteCampaignPieceSubLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campaign_piece_sub_locations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_piece_sub_locations"] });
      toast.success("Sub-localização excluída!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

// ─── Campaign Store Status ───────────────────────────────

export type CampaignStoreStatus = {
  id: string;
  campaign_id: string;
  store_id: string;
  enabled: boolean;
  /** Ajuste de logística só nesta campanha (NULL = segue o padrão da loja). */
  tipo_entrega: DeliveryType | null;
  created_at: string;
};

/** Consulta única (paginada) de campaign_store_status — compartilhada pelo cache. */
function campaignStoreStatusQuery(campaignId: string | undefined) {
  return {
    queryKey: ["campaign_store_status", campaignId] as const,
    queryFn: async (): Promise<CampaignStoreStatus[]> => {
      if (!campaignId) return [];
      return await supabasePaginate<CampaignStoreStatus>((from, to) =>
        supabase
          .from("campaign_store_status")
          .select("*", { count: "exact" })
          .eq("campaign_id", campaignId)
          .order("id").range(from, to) as any
      );
    },
    enabled: !!campaignId,
  };
}

/**
 * Ajustes de logística da campanha (store_id → tipo). Reaproveita a mesma
 * consulta/cache de useCampaignStoreStatus (o realtime fica nela).
 */
export function useCampaignDeliveryOverrides(campaignId: string | undefined) {
  const query = useQuery(campaignStoreStatusQuery(campaignId));
  const overrides = useMemo(() => buildDeliveryOverrideMap(query.data ?? []), [query.data]);
  return { overrides, isLoading: query.isLoading, isFetched: query.isFetched, error: query.error };
}

export function useCampaignStoreStatus(campaignId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery(campaignStoreStatusQuery(campaignId));

  // Realtime: refresh when status changes from any tab/user
  useEffect(() => {
    if (!campaignId) return;
    const channel = supabase
      .channel(`campaign-store-status-rt-${campaignId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_store_status", filter: `campaign_id=eq.${campaignId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["campaign_store_status", campaignId] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [campaignId, qc]);

  return query;
}

export function useUpsertCampaignStoreStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ campaignId, storeId, enabled }: { campaignId: string; storeId: string; enabled: boolean }) => {
      const { data: existing } = await supabase
        .from("campaign_store_status")
        .select("id")
        .eq("campaign_id", campaignId)
        .eq("store_id", storeId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from("campaign_store_status").update({ enabled }).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("campaign_store_status").insert({ campaign_id: campaignId, store_id: storeId, enabled });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_store_status"] }); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

/**
 * Grava o tipo de logística SÓ nesta campanha (campaign_store_status), por
 * campaign_id+store_id, sem mexer em enabled (linha nova nasce enabled=true
 * pelo default). tipo = null volta ao padrão da loja. Nunca grava client_stores.
 */
export function useSetCampaignDeliveryTypes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ campaignId, changes }: { campaignId: string; changes: Array<{ storeId: string; tipo: DeliveryType | null }> }) => {
      if (!campaignId) throw new Error("Campanha não informada.");
      const rows = changes
        .filter((c) => !!c.storeId && (c.tipo === null || isDeliveryType(c.tipo)))
        .map((c) => ({ campaign_id: campaignId, store_id: c.storeId, tipo_entrega: c.tipo }));
      for (let i = 0; i < rows.length; i += 500) {
        const { error } = await supabase
          .from("campaign_store_status")
          .upsert(rows.slice(i, i + 500), { onConflict: "campaign_id,store_id" });
        if (error) throw error;
      }
      return rows.length;
    },
    onSettled: (_d, _e, vars) => {
      qc.invalidateQueries({ queryKey: ["campaign_store_status", vars.campaignId] });
      // Contagens que dependem do tipo efetivo (painel de status / resumo).
      qc.invalidateQueries({ queryKey: ["campaign_stats"] });
      qc.invalidateQueries({ queryKey: ["campaign-summary-kpis"] });
    },
  });
}

export function useBulkUpsertCampaignStoreStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ campaignId, storeIds, enabled }: { campaignId: string; storeIds: string[]; enabled: boolean }) => {
      for (const storeId of storeIds) {
        const { data: existing } = await supabase
          .from("campaign_store_status")
          .select("id")
          .eq("campaign_id", campaignId)
          .eq("store_id", storeId)
          .maybeSingle();

        if (existing) {
          await supabase.from("campaign_store_status").update({ enabled }).eq("id", existing.id);
        } else {
          await supabase.from("campaign_store_status").insert({ campaign_id: campaignId, store_id: storeId, enabled });
        }
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_store_status"] }); toast.success("Status atualizado!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

// ─── CEP Lookup ──────────────────────────────────────────

export async function fetchAddressByCep(cep: string) {
  const clean = cep.replace(/\D/g, "");
  if (clean.length !== 8) return null;
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cep-lookup?cep=${clean}`;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    const response = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
    });
    if (!response.ok) {
      console.error("CEP lookup failed:", response.status, await response.text());
      return null;
    }
    const data = await response.json();
    if (data.error) {
      console.error("CEP lookup error data:", data.error);
      return null;
    }
    return data as {
      street: string;
      neighborhood: string;
      city: string;
      state: string;
      complement: string;
    };
  } catch {
    return null;
  }
}

// ─── CNPJ Lookup ─────────────────────────────────────────

// Calculate CNPJ check digits for a 12-digit base
function calcCnpjCheckDigits(base12: string): string {
  const weights1 = [5,4,3,2,9,8,7,6,5,4,3,2];
  const weights2 = [6,5,4,3,2,9,8,7,6,5,4,3,2];
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(base12[i]) * weights1[i];
  const d1 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  const base13 = base12 + d1;
  sum = 0;
  for (let i = 0; i < 13; i++) sum += parseInt(base13[i]) * weights2[i];
  const d2 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  return base13 + d2;
}

async function fetchBrasilApi(cnpj14: string) {
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj14}`);
    if (res.ok) {
      const data = await res.json();
      if (data.razao_social !== undefined) {
        const ieList = (data.inscricoes_estaduais || []).map((ie: any) => ({
          inscricao_estadual: ie.inscricao_estadual || ie,
          ativo: ie.ativo !== undefined ? ie.ativo : true,
        }));
        return {
          razao_social: data.razao_social || "",
          nome_fantasia: data.nome_fantasia || "",
          inscricoes_estaduais: ieList,
          street: data.logradouro || "",
          number: data.numero || "",
          complement: data.complemento || "",
          neighborhood: data.bairro || "",
          city: data.municipio || "",
          state: data.uf || "",
          zip_code: data.cep || "",
        };
      }
    }
  } catch { /* skip */ }
  return null;
}

export async function fetchCnpjData(cnpj: string) {
  const clean = cnpj.replace(/\D/g, "");
  if (clean.length !== 14) return null;

  // Try BrasilAPI first
  const result = await fetchBrasilApi(clean);
  if (!result) {
    // Fallback: try ReceitaWS
    try {
      const res = await fetch(`https://receitaws.com.br/v1/cnpj/${clean}`, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status !== "ERROR" && data.nome) {
          return {
            razao_social: data.nome || "",
            nome_fantasia: data.fantasia || "",
            inscricoes_estaduais: [] as Array<{ inscricao_estadual: string; ativo: boolean }>,
            street: data.logradouro || "",
            number: data.numero || "",
            complement: data.complemento || "",
            neighborhood: data.bairro || "",
            city: data.municipio || "",
            state: data.uf || "",
            zip_code: data.cep || "",
          };
        }
      }
    } catch { /* skip */ }
    return null;
  }

  // If IE is empty and this is a FILIAL, try fetching from MATRIZ
  const hasIE = result.inscricoes_estaduais.some((ie) => ie.inscricao_estadual);
  const branchCode = clean.substring(8, 12); // 0001 = matriz
  if (!hasIE && branchCode !== "0001") {
    const matrizBase = clean.substring(0, 8) + "0001";
    const matrizCnpj = calcCnpjCheckDigits(matrizBase);
    console.log(`Filial sem IE, buscando matriz: ${matrizCnpj}`);
    const matrizData = await fetchBrasilApi(matrizCnpj);
    if (matrizData && matrizData.inscricoes_estaduais.length > 0) {
      result.inscricoes_estaduais = matrizData.inscricoes_estaduais;
    }
  }

  return result;
}

// ─── Client Store Models ─────────────────────────────────

export type ClientStoreModel = {
  id: string;
  client_id: string;
  name: string;
  created_at: string;
};

export function useClientStoreModels(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client_store_models", clientId],
    queryFn: async () => {
      if (!clientId) return [];
      const { data, error } = await supabase
        .from("client_store_models")
        .select("*")
        .eq("client_id", clientId)
        .order("name");
      if (error) throw error;
      return data as ClientStoreModel[];
    },
    enabled: !!clientId,
  });
}

export function useAddClientStoreModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (model: { client_id: string; name: string }) => {
      const { error } = await supabase.from("client_store_models").insert(model);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["client_store_models"] }); toast.success("Modelo adicionado!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteClientStoreModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_store_models").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["client_store_models"] }); toast.success("Modelo removido!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

// ─── Campaign Kits ───────────────────────────────────────

export function useCampaignKits(campaignId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["campaign_kits", campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      const { data, error } = await supabase
        .from("campaign_kits")
        .select("*")
        .eq("campaign_id", campaignId)
        .eq("is_deleted", false)
        .order("display_order");
      if (error) throw error;
      return data as CampaignKit[];
    },
    enabled: !!campaignId,
  });

  useEffect(() => {
    if (!campaignId) return;
    const channel = supabase
      .channel(`campaign-kits-rt-${campaignId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_kits", filter: `campaign_id=eq.${campaignId}` },
        () => qc.invalidateQueries({ queryKey: ["campaign_kits", campaignId] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [campaignId, qc]);

  return query;
}

export function useAddCampaignKit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (kit: { campaign_id: string; name: string; code: number; display_order?: number }) => {
      // Kits live in the [10000, ...] display_order namespace to keep them sorted after standalone pieces
      // and to prevent collisions that destabilize matrix column identity.
      let resolvedOrder = kit.display_order;
      if (resolvedOrder === undefined || resolvedOrder === null) {
        const { data: maxRow } = await supabase
          .from("campaign_kits")
          .select("display_order")
          .eq("campaign_id", kit.campaign_id)
          .gte("display_order", 10000)
          .order("display_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        resolvedOrder = (maxRow?.display_order ?? 9999) + 1;
      }
      const { data, error } = await supabase.from("campaign_kits").insert({ ...kit, display_order: resolvedOrder }).select().single();
      if (error) throw error;
      return data as CampaignKit;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_kits"] }); toast.success("Kit criado!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteCampaignKit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // Soft delete kit if any approved budget references it
      const { data: approvedRef } = await supabase
        .from("budget_prices")
        .select("id, budget_suppliers!inner(negotiation_status)")
        .eq("kit_id", id)
        .eq("budget_suppliers.negotiation_status", "approved")
        .limit(1);

      if ((approvedRef?.length ?? 0) > 0) {
        const { error } = await supabase
          .from("campaign_kits")
          .update({ is_deleted: true, deleted_at: new Date().toISOString() } as never)
          .eq("id", id);
        if (error) throw error;
        return;
      }

      const { error } = await supabase.from("campaign_kits").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_kits"] });
      qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_store_pieces"] });
      qc.invalidateQueries({ queryKey: ["budget_negotiation_store_pieces"] });
      toast.success("Kit removido!");
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateCampaignKit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (kit: { id: string } & Partial<CampaignKit>) => {
      const { id, ...updates } = kit;
      const { data, error } = await supabase.from("campaign_kits").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data as CampaignKit;
    },
    onMutate: async ({ id, ...data }) => {
      qc.setQueriesData<CampaignKit[]>({ queryKey: ["campaign_kits"] }, (old) =>
        old ? old.map((k) => k.id === id ? { ...k, ...data } : k) : old
      );
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["campaign_kits"] }); },
    onSuccess: () => { toast.success("Kit atualizado!"); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useCampaignKitPieces(campaignId: string | undefined) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["campaign_kit_pieces", campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      // Get all kit IDs for the campaign first
      const { data: kits } = await supabase
        .from("campaign_kits")
        .select("id")
        .eq("campaign_id", campaignId)
        .eq("is_deleted", false);
      if (!kits || kits.length === 0) return [];
      const kitIds = kits.map(k => k.id);
      const { data, error } = await supabase
        .from("campaign_kit_pieces")
        .select("*")
        .in("kit_id", kitIds)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as CampaignKitPiece[];
    },
    enabled: !!campaignId,
  });

  useEffect(() => {
    if (!campaignId) return;
    const channel = supabase
      .channel(`campaign-kit-pieces-rt-${campaignId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_kits", filter: `campaign_id=eq.${campaignId}` },
        () => qc.invalidateQueries({ queryKey: ["campaign_kit_pieces", campaignId] })
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaign_kit_pieces" },
        () => qc.invalidateQueries({ queryKey: ["campaign_kit_pieces", campaignId] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [campaignId, qc]);

  return query;
}

export function useReorderCampaignKitPieces() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: { id: string; display_order: number }[]) => {
      // Write in parallel (single round-trip latency instead of N sequential ones)
      const results = await Promise.all(
        updates.map((u) =>
          supabase
            .from("campaign_kit_pieces")
            .update({ display_order: u.display_order })
            .eq("id", u.id)
        )
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    },
    onMutate: async (updates) => {
      await qc.cancelQueries({ queryKey: ["campaign_kit_pieces"] });
      // Snapshot all cached kit-piece lists for rollback
      const snapshot = qc.getQueriesData<CampaignKitPiece[]>({ queryKey: ["campaign_kit_pieces"] });
      const orderById = new Map(updates.map((u) => [u.id, u.display_order]));
      // Optimistically apply the new order so the UI re-sorts instantly
      qc.setQueriesData<CampaignKitPiece[]>({ queryKey: ["campaign_kit_pieces"] }, (old) => {
        if (!old) return old;
        const next = old.map((kp) =>
          orderById.has(kp.id) ? { ...kp, display_order: orderById.get(kp.id)! } : kp
        );
        next.sort((a, b) => {
          const d = (a.display_order ?? 0) - (b.display_order ?? 0);
          if (d !== 0) return d;
          return String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""));
        });
        return next;
      });
      return { snapshot };
    },
    onError: (e: any, _updates, context) => {
      if (context?.snapshot) {
        for (const [key, data] of context.snapshot) qc.setQueryData(key, data);
      }
      toast.error("Erro ao reordenar: " + e.message);
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] }); },
  });
}

export function useAddCampaignKitPiece() {
  const qc = useQueryClient();
  return useMutation({
    /**
     * keepKitQuantity (padrão true): a peça nova recebe, em cada loja, a
     * quantidade que o kit já tinha — incluir uma peça nunca zera o kit.
     * Fluxos que montam um kit novo passam false.
     */
    mutationFn: async (kitPiece: { kit_id: string; piece_id: string; quantity?: number; keepKitQuantity?: boolean }) => {
      // Compute next display_order for this kit
      const { data: existing } = await supabase
        .from("campaign_kit_pieces")
        .select("display_order")
        .eq("kit_id", kitPiece.kit_id)
        .order("display_order", { ascending: false })
        .limit(1);
      const nextOrder = (existing && existing[0]?.display_order != null) ? existing[0].display_order + 1 : 0;
      const { error } = await supabase.from("campaign_kit_pieces").insert({
        kit_id: kitPiece.kit_id,
        piece_id: kitPiece.piece_id,
        quantity: kitPiece.quantity ?? 1,
        display_order: nextOrder,
      });
      if (error) throw error;

      if (kitPiece.keepKitQuantity === false) return;
      try {
        const filled = await fillNewKitPieceQuantities({
          kitId: kitPiece.kit_id,
          pieceId: kitPiece.piece_id,
          qtyPerKit: kitPiece.quantity ?? 1,
        });
        if (filled > 0) {
          toast.success(`Quantidade do kit mantida: a peça incluída recebeu a quantidade do kit em ${filled} loja(s).`);
        }
      } catch (e: any) {
        console.error("Falha ao manter as quantidades do kit:", e);
        toast.error(
          "A peça foi incluída no kit, mas não consegui copiar para ela a quantidade do kit. O kit pode aparecer zerado no Rateio até a peça receber quantidade: " +
            (e?.message ?? e),
          { duration: 12000 },
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_store_pieces"] });
      qc.invalidateQueries({ queryKey: ["budget_negotiation_store_pieces"] });
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useUpdateCampaignKitPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      const { error } = await supabase.from("campaign_kit_pieces").update({ quantity }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] }); },
    onError: (e) => toast.error("Erro: " + e.message),
  });
}

export function useDeleteCampaignKitPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data: cleanedRows, error } = await supabase.rpc(
        "delete_kit_piece_with_cleanup" as any,
        { p_kit_piece_id: id } as any
      );
      if (error) throw error;
      if (Number(cleanedRows ?? 0) > 0) {
        toast.success(
          "Peça removida do kit. Como ela é somente de kit e não pertence a nenhum outro kit ativo, as quantidades dela em lojas e na recotação também foram zeradas."
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaign_kit_pieces"] });
      qc.invalidateQueries({ queryKey: ["campaign_store_pieces"] });
      qc.invalidateQueries({ queryKey: ["budget_negotiation_store_pieces"] });
    },
    onError: (e: any) => toast.error("Erro: " + (e?.message ?? e)),
  });
}
