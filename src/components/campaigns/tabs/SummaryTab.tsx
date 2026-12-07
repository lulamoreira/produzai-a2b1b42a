import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Camera, LayoutGrid, Store, AlertTriangle, DollarSign, Layers, LayoutList, Grid3X3, Package, MapPin, ClipboardCheck, FileSpreadsheet, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { exportCampaignPlan } from "@/lib/exportCampaignPlan";
import CampaignStatusDashboard from "@/components/CampaignStatusDashboard";
import SupportMaterialsSection from "@/components/SupportMaterialsSection";
import ModuleGrid from "@/components/ModuleGrid";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPendingInstallationsCount } from "@/lib/pendingInstallations";
import { Card } from "@/components/ui/card";
import { useCampaignDeliveryOverrides } from "@/hooks/useMultiClientData";
import { countByDeliveryType, DELIVERY_LABELS, DELIVERY_TYPES } from "@/lib/deliveryType";
import { cn } from "@/lib/utils";

interface SummaryTabProps {
  campaignId: string;
  stores: any[];
  visiblePieces: any[];
  kits: any[];
  kitPieces?: any[];
  campaign?: any;
  client?: any;
  agency?: any;
  canEditCampaign: boolean;
  canViewSchedules: boolean;
  canViewInstallations: boolean;
  canViewOccurrences: boolean;
  lalPerms: any;
  canViewStores: boolean;
  canViewCampaignStores: boolean;
  isAdmin: boolean;
  isAdminOrMaster: boolean;
  canViewPieces: boolean;
  onNavigate: (section: string, filter?: any) => void;
  campaignKpis?: {
    stores: number;
    pieces: number;
    pendingInstallations: number;
    pendingApprovals: number;
  };
}
export default function SummaryTab({
  campaignId,
  stores,
  visiblePieces,
  kits,
  kitPieces = [],
  campaign,
  client,
  agency,
  canEditCampaign,
  canViewSchedules,
  canViewInstallations,
  canViewOccurrences,
  lalPerms,
  canViewStores,
  canViewCampaignStores,
  isAdmin,
  isAdminOrMaster,
  canViewPieces,
  onNavigate,
  campaignKpis: externalKpis
}: SummaryTabProps) {
  const { t } = useTranslation();

  // Agendamento, Instalações e Ocorrências só existem na versão mais recente da
  // cadeia de renegociação; o painel de status lê dessa versão. Mesma consulta
  // (e cache) usada em CampaignDetail.
  const { data: latestCampaignId, isLoading: loadingLatestCampaign } = useQuery({
    queryKey: ["latest-campaign-in-chain", campaignId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_latest_campaign_in_chain", { p_campaign_id: campaignId });
      if (error) return null;
      return (data as string | null) ?? null;
    },
    enabled: !!campaignId,
    staleTime: 60_000,
  });

  const { data: internalKpis } = useQuery({
    // Pending installations come from the newest campaign of the chain, so the
    // key carries it and the query waits for it (no flash of a wrong number).
    queryKey: ["campaign-summary-kpis", campaignId, latestCampaignId ?? null, "summary-tab"],
    queryFn: async () => {
      // Find client_id first if not available in props (though it should be via parent)
      const { data: campaign } = await supabase.from("campaigns").select("client_id").eq("id", campaignId).single();
      const clientId = campaign?.client_id;

      const storesRes = await supabase.from("client_stores").select("id, tipo_entrega, active").eq("client_id", clientId);
      const allStores = storesRes.data ?? [];
      const totalStores = allStores.length;
      const activeStores = allStores.filter((s: any) => s.active !== false).length;

      const piecesRes = await supabase.from("campaign_pieces").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId).eq("is_deleted", false);
      const kitsRes = await supabase.from("campaign_kits").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId);
      // Same rule as the status panel: date+time, store with logistics, newest version.
      const pendingInstCount = await fetchPendingInstallationsCount(latestCampaignId ?? campaignId);

      return {
        stores: totalStores,
        activeStores,
        pieces: (piecesRes.count || 0) + (kitsRes.count || 0),
        pendingInstallations: pendingInstCount,
        pendingApprovals: 0
      };
    },
    enabled: !!campaignId && !externalKpis && !loadingLatestCampaign
  });

  // Contagem por tipo de logística EFETIVO nesta campanha (ajuste ?? padrão da loja),
  // sobre as lojas ativas da campanha.
  const { overrides: deliveryOverrides } = useCampaignDeliveryOverrides(campaignId);
  const deliveryCounts = React.useMemo(
    () => countByDeliveryType(Array.isArray(stores) ? stores : [], deliveryOverrides),
    [stores, deliveryOverrides],
  );

  const baseKpis = externalKpis || internalKpis;
  const campaignKpis = {
    stores: stores?.length || baseKpis?.stores || 0,
    activeStores: (internalKpis as any)?.activeStores ?? (Array.isArray(stores) ? stores.filter((s: any) => s?.active !== false).length : 0),
    pieces: baseKpis?.pieces || (visiblePieces?.length || 0) + (kits?.length || 0) || 0,
    pendingInstallations: baseKpis?.pendingInstallations || 0,
    pendingApprovals: baseKpis?.pendingApprovals || 0,
  };


  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setOwnerEmail(data.user?.email ?? null);
    });
  }, []);
  const isOwner = ownerEmail === "lula1973@gmail.com";
  const [exportingPlan, setExportingPlan] = useState(false);

  const handleExportPlan = async () => {
    if (!campaign) {
      toast.error("Dados da campanha indisponíveis");
      return;
    }
    setExportingPlan(true);
    const tId = toast.loading("Preparando exportação PLAN...");
    try {
      await exportCampaignPlan({
        campaign: { id: campaignId, name: campaign?.name || "campanha" },
        client: client ? { id: client.id, name: client.name } : null,
        agency: agency ? { name: agency.name } : null,
        pieces: visiblePieces || [],
        kits: kits || [],
        kitPieces: kitPieces || [],
        stores: stores || [],
        onProgress: (msg) => toast.loading(msg, { id: tId }),
      });
      toast.success("PLAN exportado com sucesso!", { id: tId });
    } catch (e: any) {
      console.error("[exportCampaignPlan]", e);
      toast.error(`Falha na exportação: ${e?.message || e}`, { id: tId });
    } finally {
      setExportingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {isOwner && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={handleExportPlan} disabled={exportingPlan}>
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            {exportingPlan ? "Exportando..." : "Exportar PLAN (beta)"}
          </Button>
        </div>
      )}
      {/* Campaign KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">

        {[
          { label: t("campaign.kpi.stores"), value: campaignKpis?.stores, icon: Store },
          { label: t("campaign.kpi.activeStores", { defaultValue: "Lojas ativas" }), value: campaignKpis?.activeStores, icon: Store },
          { label: t("campaign.kpi.pieces"), value: campaignKpis?.pieces, icon: Package },
          { label: t("campaign.kpi.pendingInstallations"), value: campaignKpis?.pendingInstallations, icon: MapPin },
          { label: t("campaign.kpi.pendingApprovals"), value: campaignKpis?.pendingApprovals, icon: ClipboardCheck },
        ].map((kpi, idx) => (
          <Card key={idx} className="bg-stone-50 dark:bg-stone-900/50 p-4 border-stone-100 dark:border-stone-800 relative overflow-hidden group">
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-400 uppercase tracking-widest font-medium mb-1">
                {kpi.label}
              </span>
              <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                {kpi.value ?? 0}
              </span>
            </div>
            <kpi.icon className="absolute top-4 right-4 w-4 h-4 text-[#C2714F] opacity-80" />
          </Card>
        ))}
      </div>
      {/* KPI Stats moved to Header or kept here? The user prompt suggests SummaryTab is the overview */}
      <div className="flex items-baseline gap-3 flex-wrap">
        <button onClick={() => onNavigate("stores")} className="inline-flex items-baseline gap-1.5 group cursor-pointer">
          <span className="text-xl font-bold text-foreground">{campaignKpis?.stores}</span>
          <span className="text-[13px] text-muted-foreground group-hover:underline">{t("stores.totalStores")}</span>

        </button>
        <span className="text-border-default">·</span>
        <button onClick={() => onNavigate("pieces")} className="inline-flex items-baseline gap-1.5 group cursor-pointer">
          <span className="text-xl font-bold text-foreground">{campaignKpis?.pieces || (visiblePieces?.length || 0) + (kits?.length || 0)}</span>
          <span className="text-[13px] text-muted-foreground group-hover:underline">{t("pieces.registered")}</span>

        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 -mt-3" aria-label="Lojas por tipo de logística nesta campanha">
        {DELIVERY_TYPES.map((tipo) => (
          <button
            key={tipo}
            type="button"
            onClick={() => onNavigate("stores")}
            title={`${DELIVERY_LABELS[tipo].text}: ${deliveryCounts[tipo]} loja(s) nesta campanha`}
            className={cn(
              "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold hover:opacity-80",
              DELIVERY_LABELS[tipo].badgeClass,
              deliveryCounts[tipo] === 0 && "opacity-50",
            )}
          >
            <span aria-hidden>{DELIVERY_LABELS[tipo].emoji}</span>
            <span>{DELIVERY_LABELS[tipo].text}</span>
            <span className="tabular-nums">{deliveryCounts[tipo]}</span>
          </button>
        ))}
      </div>

      {!loadingLatestCampaign && (
        <CampaignStatusDashboard
          campaignId={latestCampaignId ?? campaignId}
          onNavigate={(section, filter) => {
            onNavigate(section, filter);
          }}
        />
      )}

      <SupportMaterialsSection campaignId={campaignId} canEdit={canEditCampaign} />

      <ModuleGrid
        items={[
          { key: "scheduling", label: t("modules.scheduling"), icon: CalendarDays, visible: canViewSchedules, color: "#5C6B3F" },
          { key: "installations", label: t("modules.installations"), icon: Camera, visible: canViewInstallations, color: "#7B5E3A" },
          { key: "loja_a_loja", label: t("modules.loja_a_loja"), icon: LayoutGrid, visible: lalPerms.canViewModule, color: "#5B7B5E" },
          { key: "stores", label: t("modules.stores"), icon: Store, visible: canViewStores || canViewCampaignStores, color: "#6B4F2E" },
          
          { key: "budgets", label: t("modules.budgets"), icon: DollarSign, visible: isAdmin, color: "#4A5568" },
          { key: "adjustments", label: "Ajustes", icon: Layers, visible: isAdminOrMaster, color: "#6E5A7A" },
          { key: "people", label: t("modules.people", "Pessoas"), icon: Users, visible: isAdminOrMaster, color: "#5A6B7A" },
          { key: "pieces", label: t("modules.pieces"), icon: LayoutList, visible: canViewPieces, color: "#A07850" },
          { key: "matrix", label: t("modules.matrix"), icon: Grid3X3, visible: canViewCampaignStores, color: "#8C6F4E" },
          { key: "occurrences", label: t("modules.occurrences"), icon: AlertTriangle, visible: canViewOccurrences, color: "#7A3B2E" },
          { key: "mockup", label: "Mockup", icon: LayoutGrid, visible: true, color: "#7A6A8C" },
        ]}
        onSelect={(key) => onNavigate(key)}
      />
    </div>
  );
}