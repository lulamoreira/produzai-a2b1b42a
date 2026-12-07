import {
  EXPLICIT_VERSION_PARAM,
  isExplicitCampaignVersion,
  shouldRedirectToLatest,
  isLatestOnlySection,
  latestOnlySectionState,
  latestCampaignPath,
  LATEST_ONLY_SECTION_MESSAGE,
} from "@/lib/campaignVersionLink";
import { Fragment, useState, useMemo, useCallback, useRef, useEffect, lazy, Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { capitalizeName } from "@/lib/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  useCampaign, useClient, useClientStores, useCampaignPieces, useCampaignStorePieces,
  useAddCampaignPiece, useDeleteCampaignPiece, useUpdateCampaignPiece, useUpdateCampaignStorePiece, useUpdateCampaign,
  useCampaignPieceLocations, useAddCampaignPieceLocation, useDeleteCampaignPieceLocation,
  useCampaignPieceSubLocations,
  useUpdateClientStore,
  useCampaignStoreStatus, useUpsertCampaignStoreStatus, useBulkUpsertCampaignStoreStatus,
  useClientStoreModels,
  useCampaignKits, useAddCampaignKit, useDeleteCampaignKit, useUpdateCampaignKit,
  useCampaignKitPieces, useAddCampaignKitPiece, useDeleteCampaignKitPiece, useUpdateCampaignKitPiece, useReorderCampaignKitPieces,
  useBulkUpdateCampaignStorePieces,
} from "@/hooks/useMultiClientData";
import { useClientPermission } from "@/hooks/useClientPermission";
import { useUserRole } from "@/hooks/useUserRole";
import { useUserDirectAccess } from "@/hooks/useUserDirectAccess";
import { useLojaALojaPermissions } from "@/hooks/useLojaALojaPermissions";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CampaignHeader } from "@/components/campaigns/CampaignHeader";
import {
  SummaryTab, PiecesTab, OccurrencesTab, SchedulingTab, InstallationsTab,
  BudgetTab, ApprovalsTab, MatrixTab, StoresTab, HistoryTab, MockupTab, LojaALojaTab, BriefingTab
} from "@/components/campaigns/tabs";
import TabErrorBoundary from "@/components/campaigns/TabErrorBoundary";
const CampaignPeopleTab = lazy(() => import("@/components/campaigns/CampaignPeopleTab"));
import { useUIVersion } from "@/hooks/useUIVersion";
import RateioTabV2 from "@/components/v2/campaigns/RateioTabV2";
import { useActiveAdjustment } from "@/hooks/useAdjustments";
import { useAdjustmentRateio } from "@/hooks/useAdjustmentRateio";
import { useNegotiationStorePieces, useCampaignNegotiationStorePieces } from "@/hooks/useNegotiationStorePieces";
import OccurrencesPortalV2 from "@/pages/v2/OccurrencesPortalV2";
import OccurrencesPortal from "@/pages/OccurrencesPortal";
import CampaignBackupDialog from "@/components/CampaignBackupDialog";
import { fetchPendingInstallationsCount } from "@/lib/pendingInstallations";


function buildInterleavedOrder(
  pieces: any[],
  kits: any[],
  kitPieces: any[]
): Array<{ type: 'piece' | 'kit'; item: any }> {
  const standalone = pieces.filter(p => !p.kit_only);
  const kitOnly = pieces.filter(p => p.kit_only);
  const topLevel = [
    ...standalone.map(p => ({ type: 'piece' as const, item: p, order: p.display_order ?? 0 })),
    ...kits.map(k => ({ type: 'kit' as const, item: k, order: k.display_order ?? 0 })),
  ].sort((a, b) => a.order - b.order);

  const result: Array<{ type: 'piece' | 'kit'; item: any }> = [];

  for (const entry of topLevel) {
    result.push({ type: entry.type, item: entry.item });
    if (entry.type === 'kit') {
      const kpIds = new Set(kitPieces.filter((kp: any) => kp.kit_id === entry.item.id).map((kp: any) => kp.piece_id));
      const children = kitOnly
        .filter(p => kpIds.has(p.id))
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
      for (const p of children) result.push({ type: 'piece' as const, item: p });
    }
  }

  return result;
}

const CampaignDetail = () => {
  const { agencyId, clientId, campaignId } = useParams<{ agencyId: string; clientId: string; campaignId: string }>();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const locationState = location.state as { initialSection?: string; limitedMode?: boolean } | null;
  const isLimitedMode = locationState?.limitedMode || false;
  const { version } = useUIVersion();

  const { isAdmin, isAdminOrMaster } = useUserRole();
  const { isLimited, campaigns: myCampaigns } = useUserDirectAccess();
  const myCampaignAccess = myCampaigns.find(c => c.campaignId === campaignId);
  const userModules = myCampaignAccess?.modules ?? [];
  const hasModule = (mod: string) => !isLimited || userModules.includes(mod);


  const lalPerms = useLojaALojaPermissions(campaignId, clientId);
  const { data: campaign, isLoading: loadingCampaign } = useCampaign(campaignId);

  // Old links to a superseded campaign of a renegotiation chain go to the newest
  // campaign, with a full page reload so every module loads fresh data. Explicit
  // clicks on an older version ("Ver campanha original", campaign list cards)
  // stay on it whenever the user can open it.
  const explicitVersion = isExplicitCampaignVersion(location.search);
  const { data: latestCampaignId, isLoading: loadingLatestCampaign } = useQuery({
    queryKey: ["latest-campaign-in-chain", campaignId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_latest_campaign_in_chain", { p_campaign_id: campaignId! });
      if (error) return null;
      return (data as string | null) ?? null;
    },
    enabled: !!campaignId,
    staleTime: 60_000,
  });
  useEffect(() => {
    if (!campaignId) return;
    const redirect = shouldRedirectToLatest({
      campaignId,
      latestId: latestCampaignId,
      explicit: explicitVersion,
      campaignLoading: loadingCampaign,
      campaignLoaded: !!campaign,
    });
    if (!redirect || !latestCampaignId) return;
    // Latest-only modules are handled by their own redirect (with a notice) below.
    if (isLatestOnlySection(new URLSearchParams(window.location.search).get("section"))) return;
    const newPath = window.location.pathname.replace(`/campaigns/${campaignId}`, `/campaigns/${latestCampaignId}`);
    if (newPath === window.location.pathname) return;
    const params = new URLSearchParams(window.location.search);
    params.delete(EXPLICIT_VERSION_PARAM);
    const qs = params.toString();
    window.location.replace(`${newPath}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [campaignId, latestCampaignId, explicitVersion, loadingCampaign, campaign, location.search]);
  const { data: client } = useClient(clientId);
  const { data: agency } = useQuery({
    queryKey: ["agency", agencyId],
    queryFn: async () => {
      const { data } = await supabase.from("agencies").select("name, color").eq("id", agencyId).maybeSingle();
      return data;
    },
    enabled: !!agencyId,
  });

  const { data: allStores = [] } = useClientStores(clientId);
  const { data: campaignStoreStatus = [] } = useCampaignStoreStatus(campaignId);
  const stores = useMemo(() => {
    return allStores.filter(s => {
      const status = campaignStoreStatus.find(st => st.store_id === s.id);
      return status ? status.enabled : true;
    });
  }, [allStores, campaignStoreStatus]);

  const { data: pieces = [], refetch: refetchPieces } = useCampaignPieces(campaignId);
  const { data: storePieces = [], isLoading: loadingStorePieces, isFetching: fetchingStorePieces } = useCampaignStorePieces(campaignId);
  const { data: kits = [] } = useCampaignKits(campaignId);
  const { data: kitPieces = [] } = useCampaignKitPieces(campaignId);
  const { data: pieceLocations = [] } = useCampaignPieceLocations(campaignId);
  const { data: pieceSubLocations = [] } = useCampaignPieceSubLocations(campaignId);

  const { data: campaignKpis } = useQuery({
    // Pending installations are read from the newest campaign of the chain
    // (field modules only live there), so the key carries it and the query
    // waits for it to resolve instead of flashing the old version's number.
    queryKey: ["campaign-summary-kpis", campaignId, latestCampaignId ?? null],
    queryFn: async () => {
      // Independent counts run together; stores already come from the shared store query.
      const [piecesRes, kitsRes, pendingInstallationsCount] = await Promise.all([
        supabase.from("campaign_pieces").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId).eq("is_deleted", false),
        supabase.from("campaign_kits").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId),
        // Same rule as the status panel "Pendentes": date+time, store with logistics.
        fetchPendingInstallationsCount(latestCampaignId ?? campaignId!),
      ]);
      
      // Approvals might be in budget_suppliers or other tables, using 0 for now as user_approvals doesn't exist
      const pendingApprovalsRes = { count: 0 }; 

      return {
        stores: stores.length,
        pieces: (piecesRes.count || 0) + (kitsRes.count || 0),
        pendingInstallations: pendingInstallationsCount,
        pendingApprovals: pendingApprovalsRes.count || 0
      };
    },
    enabled: !!campaignId && !!clientId && !loadingLatestCampaign
  });

  const updateCampaign = useUpdateCampaign();
  const addPiece = useAddCampaignPiece();
  const updatePiece = useUpdateCampaignPiece();
  const deletePiece = useDeleteCampaignPiece();
  const addKit = useAddCampaignKit();
  const updateKit = useUpdateCampaignKit();
  const deleteKit = useDeleteCampaignKit();
  const addKitPiece = useAddCampaignKitPiece();
  const updateKitPiece = useUpdateCampaignKitPiece();
  const deleteKitPiece = useDeleteCampaignKitPiece();
  const reorderKitPieces = useReorderCampaignKitPieces();


  const [activeSection, setActiveSectionState] = useState<string | null>(() => {
    return locationState?.initialSection || new URLSearchParams(location.search).get("section") || "summary";
  });
  const [backupOpen, setBackupOpen] = useState(false);

  // Keep activeSection in sync with URL changes (e.g. from sidebar clicks)
  useEffect(() => {
    const section = new URLSearchParams(location.search).get("section") || "summary";
    if (section !== activeSection) {
      setActiveSectionState(section);
    }
  }, [location.search, activeSection]);

  const setActiveSection = useCallback((section: string | null) => {
    setActiveSectionState(section);
    const params = new URLSearchParams(location.search);
    if (section && section !== "summary") params.set("section", section); 
    else params.delete("section");
    
    navigate(`${location.pathname}${params.toString() ? `?${params}` : ""}`, { replace: true, state: location.state });
  }, [location, navigate]);

  // Agendamento, Instalações, Loja a Loja and Ocorrências only exist on the newest
  // campaign of a renegotiation chain: opening them on an older version (direct
  // link, "Ver campanha original", sidebar or in-page switch) goes to the newest one.
  const latestOnlyState = campaignId
    ? latestOnlySectionState({
        campaignId,
        latestId: latestCampaignId,
        latestLoading: loadingLatestCampaign,
        section: activeSection,
      })
    : "stay";
  useEffect(() => {
    if (latestOnlyState !== "redirect" || !campaignId || !latestCampaignId) return;
    // The newest campaign is its own latest: seed it so the destination does not wait again.
    queryClient.setQueryData(["latest-campaign-in-chain", latestCampaignId], latestCampaignId);
    navigate(
      latestCampaignPath({
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
        campaignId,
        latestId: latestCampaignId,
      }),
      { replace: true },
    );
    // Fixed id avoids a duplicate notice if the effect runs twice.
    toast.info(LATEST_ONLY_SECTION_MESSAGE, { id: "latest-only-section" });
  }, [latestOnlyState, campaignId, latestCampaignId, location.pathname, location.search, location.hash, navigate, queryClient]);

  useEffect(() => {
    if (!isLimited || !activeSection || activeSection === "summary") return;
    if (userModules.length === 0) return;
    if (!userModules.includes(activeSection)) {
      setActiveSection(userModules[0] ?? "summary");
    }
  }, [activeSection, isLimited, userModules, setActiveSection]);

  const qtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    storePieces.forEach((sp) => { map[`${sp.store_id}-${sp.piece_id}`] = Number(sp.quantity) || 0; });
    return map;
  }, [storePieces]);

  // ─── Rateio version detection (Original / Negociação / Ajuste) ───
  type RateioSource = "original" | "negotiation" | "adjustment";
  const { data: activeAdjustment, isLoading: loadingActiveAdjustment } = useActiveAdjustment(campaignId);

  const { data: budgetSuppliers = [], isLoading: loadingBudgetSuppliers } = useQuery({
    queryKey: ["budget_suppliers_winner", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data } = await supabase
        .from("budget_suppliers")
        .select("id, company_name, is_winner, negotiation_status")
        .eq("campaign_id", campaignId!);
      return data || [];
    },
  });
  const winnerSupplier = useMemo(
    () => (budgetSuppliers as any[]).find((s) => s.is_winner === true) || null,
    [budgetSuppliers]
  );
  const winnerSupplierId: string | null = winnerSupplier?.id ?? null;
  const winnerSupplierName: string = winnerSupplier?.company_name ?? "";

  // Negotiation target: winner if declared, else first supplier with negotiation_status set
  const negotiationTargetSupplier = winnerSupplier ??
    (budgetSuppliers as any[]).find((s: any) => s.negotiation_status != null) ?? null;
  const negotiationSupplierId: string | null = negotiationTargetSupplier?.id ?? null;

  const { data: negRateioCount = 0, isLoading: loadingNegRateioCount } = useQuery({
    queryKey: ["has_negotiation_rateio", campaignId, negotiationSupplierId],
    enabled: !!campaignId && !!negotiationSupplierId,
    queryFn: async () => {
      const { count } = await supabase
        .from("budget_negotiation_store_pieces" as any)
        .select("id", { count: "exact", head: true })
        .eq("campaign_id", campaignId!)
        .eq("supplier_id", negotiationSupplierId!);
      return count || 0;
    },
  });
  const hasNegotiationRateio = (negRateioCount as number) > 0;

  const { data: campaignNegCount, isLoading: loadingCampaignNegCount } = useQuery({
    queryKey: ["has_campaign_neg_rateio", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { count } = await supabase
        .from("budget_negotiation_store_pieces" as any)
        .select("id", { count: "exact", head: true })
        .eq("campaign_id", campaignId!)
        .is("supplier_id", null);
      return count ?? 0;
    },
  });
  const hasCampaignNegRateio = (campaignNegCount as number) > 0;

  // The "vigente" source is the most recent: adjustment > negotiation > original
  const vigenteSource: RateioSource =
    activeAdjustment ? "adjustment"
    : (hasCampaignNegRateio || hasNegotiationRateio) ? "negotiation"
    : "original";

  const rateioVersionsReady = !loadingActiveAdjustment && !loadingBudgetSuppliers && (!negotiationSupplierId || !loadingNegRateioCount) && !loadingCampaignNegCount;
  const availableRateioSources = useMemo<RateioSource[]>(() => {
    const sources: RateioSource[] = ["original"];
    if (hasCampaignNegRateio || (hasNegotiationRateio && negotiationSupplierId)) sources.push("negotiation");
    if (activeAdjustment) sources.push("adjustment");
    return sources;
  }, [activeAdjustment, hasNegotiationRateio, negotiationSupplierId, hasCampaignNegRateio]);


  const [rateioSource, setRateioSource] = useState<RateioSource | null>(null);
  useEffect(() => {
    if (!rateioVersionsReady) return;
    setRateioSource((current) => {
      if (current && availableRateioSources.includes(current)) return current;
      return vigenteSource;
    });
  }, [availableRateioSources, rateioVersionsReady, vigenteSource]);

  const resolvedRateioSource = rateioSource ?? vigenteSource;
  const isViewingVigente = resolvedRateioSource === vigenteSource;

  // ─── Rateio data overlays per source ───
  // Adjustment overlay: uses campaign_adjustment_store_pieces remapped to base piece ids.
  const { data: adjustmentRateio } = useAdjustmentRateio(
    resolvedRateioSource === "adjustment" ? activeAdjustment?.id : null,
  );
  // Negotiation overlay: budget_negotiation_store_pieces is already keyed by base piece_id.
  const { data: negotiationRows = [] } = useNegotiationStorePieces(
    resolvedRateioSource === "negotiation" ? negotiationSupplierId : null,
    campaignId,
    resolvedRateioSource === "negotiation",
  );

  const { data: campaignNegRows = [] } = useCampaignNegotiationStorePieces(
    campaignId,
    resolvedRateioSource === "negotiation" && hasCampaignNegRateio,
  );

  // Pick the qtyMap that matches the currently selected rateio source so the
  // matrix shows the correct quantities for Original / Negociação / Ajuste.
  const matrixQtyMap = useMemo(() => {
    if (resolvedRateioSource === "adjustment" && adjustmentRateio?.qtyMap) {
      return adjustmentRateio.qtyMap;
    }
    if (resolvedRateioSource === "negotiation") {
      const rows = hasCampaignNegRateio ? campaignNegRows : negotiationRows;
      const map: Record<string, number> = {};
      for (const row of rows as any[]) {
        map[`${row.store_id}-${row.piece_id}`] = Number(row.quantity) || 0;
      }
      return map;
    }
    return qtyMap;
  }, [resolvedRateioSource, adjustmentRateio, negotiationRows, qtyMap, hasCampaignNegRateio, campaignNegRows]);



  if (loadingCampaign || latestOnlyState !== "stay") return <div className="flex h-screen items-center justify-center">Carregando...</div>;
  
  // Restricted access check for inactive campaigns
  if (campaign && campaign.is_active === false && !isAdminOrMaster) {
    return (
      <AppLayout breadcrumbs={[{ label: t("campaign.unavailable", "Campanha indisponível") }]}>
        <div className="container mx-auto py-24 flex flex-col items-center justify-center text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-amber-500" />
          <h1 className="text-2xl font-bold">{t("campaign.unavailable_title", "Campanha indisponível")}</h1>
          <p className="text-muted-foreground max-w-md">
            {t("campaign.unavailable_description", "Esta campanha foi inativada e não está acessível no momento.")}
          </p>
          <Button onClick={() => navigate(-1)} variant="outline">
            {t("common.back", "Voltar")}
          </Button>
        </div>
      </AppLayout>
    );
  }

  if (!campaign) return <div className="flex h-screen items-center justify-center">Campanha não encontrada</div>;

  return (
    <AppLayout breadcrumbs={[{ label: campaign.name }]}>
      <div className="container mx-auto py-6 px-3 sm:px-6">

        <CampaignHeader 
          campaign={campaign} agency={agency} client={client} 
          isAdminOrMaster={isAdminOrMaster} canEditCampaign={true}
          onRename={async () => {
            const newName = prompt(t("clientDashboard.renameCampaign"), campaign.name);
            if (newName && newName.trim() !== campaign.name) {
              const formattedName = capitalizeName(newName.trim());
              await updateCampaign.mutateAsync({ id: campaignId!, name: formattedName });
            }
          }} onBackup={() => setBackupOpen(true)} onOpenSection={setActiveSection}
          activeSection={activeSection || "summary"}
          pieces={pieces} kits={kits} kitPieces={kitPieces}
          activeAdjustment={activeAdjustment}
        />

        <CampaignBackupDialog
          open={backupOpen}
          onOpenChange={setBackupOpen}
          campaignId={campaignId!}
          campaignName={campaign.name}
        />

        <Tabs value={activeSection || "summary"} onValueChange={setActiveSection} className="w-full">
          <TabsList className="mb-4 flex w-full max-w-full overflow-x-auto whitespace-nowrap justify-start gap-1 h-auto [&>*]:shrink-0">
            <TabsTrigger value="summary">{t("tabs.summary", "Resumo")}</TabsTrigger>
            {hasModule("pieces") && <TabsTrigger value="pieces">{t("tabs.pieces", "Peças")}</TabsTrigger>}
            {hasModule("matrix") && <TabsTrigger value="matrix">{t("tabs.rateio", "Rateio")}</TabsTrigger>}
            {isAdmin && <TabsTrigger value="budgets">{t("tabs.cotacoes", "Cotações")}</TabsTrigger>}
            {hasModule("occurrences") && <TabsTrigger value="occurrences">{t("occurrences.title", "Ocorrências")}</TabsTrigger>}
            
            {hasModule("scheduling") && <TabsTrigger value="scheduling" className="hidden">Agendamento</TabsTrigger>}
            {hasModule("installations") && <TabsTrigger value="installations" className="hidden">Instalações</TabsTrigger>}
            <TabsTrigger value="approvals" className="hidden">Aprovações</TabsTrigger>
            {hasModule("adjustments") && <TabsTrigger value="adjustments" className="hidden">Ajustes</TabsTrigger>}
            {isAdminOrMaster && <TabsTrigger value="people" className="hidden">Pessoas</TabsTrigger>}

            {hasModule("stores") && <TabsTrigger value="stores" className="hidden">Lojas</TabsTrigger>}
            <TabsTrigger value="history" className="hidden">Histórico</TabsTrigger>
            {hasModule("mockup") && <TabsTrigger value="mockup" className="hidden">Mockup</TabsTrigger>}
            {hasModule("loja_a_loja") && <TabsTrigger value="loja_a_loja" className="hidden">Loja a Loja</TabsTrigger>}
            {hasModule("briefing") && <TabsTrigger value="briefing" className="hidden">Briefing</TabsTrigger>}
          </TabsList>

          <TabErrorBoundary>
            <TabsContent value="summary">
              <SummaryTab 
                campaignId={campaignId!} stores={stores} visiblePieces={pieces} kits={kits}
                kitPieces={kitPieces} campaign={campaign} client={client} agency={agency}
                canEditCampaign={true} 
                canViewSchedules={hasModule("scheduling")} 
                canViewInstallations={hasModule("installations")}
                canViewOccurrences={hasModule("occurrences")}
                lalPerms={lalPerms} 
                canViewStores={hasModule("stores")} 
                canViewCampaignStores={hasModule("matrix")}
                isAdmin={isAdmin} isAdminOrMaster={isAdminOrMaster} 
                canViewPieces={hasModule("pieces")}
                onNavigate={setActiveSection}
                campaignKpis={campaignKpis}
              />

            </TabsContent>
            <TabsContent value="pieces">
              <PiecesTab 
                campaignId={campaignId!} clientId={clientId!} campaign={campaign} agency={agency} client={client}
                pieces={pieces} kits={kits} kitPieces={kitPieces} stores={stores} qtyMap={matrixQtyMap}
                canEditPieces={true} canDeletePieces={true} pieceLocations={pieceLocations} pieceSubLocations={pieceSubLocations}
                addPiece={addPiece} updatePiece={updatePiece} deletePiece={deletePiece} addKit={addKit} updateKit={updateKit} deleteKit={deleteKit}
                addKitPiece={addKitPiece} updateKitPiece={updateKitPiece} deleteKitPiece={deleteKitPiece} reorderKitPieces={reorderKitPieces}
                handleRecodificar={async () => {
                  if (!confirm(t("pieces.confirmRecode", "Deseja realmente recodificar todas as peças e kits? Isso atribuirá novos códigos sequenciais baseados na ordem de exibição."))) return;
                  
                  const toastId = toast.loading("Recodificando...");
                  try {
                    const ordered = buildInterleavedOrder(pieces, kits, kitPieces);
                    const codedPieceIds = new Set<string>();
                    let nextCode = 1;
                    for (const { type, item } of ordered) {
                      if (type === 'piece') {
                        if (!codedPieceIds.has(item.id)) {
                          await updatePiece.mutateAsync({ id: item.id, code: nextCode });
                          codedPieceIds.add(item.id);
                          nextCode++;
                        }
                      } else {
                        await updateKit.mutateAsync({ id: item.id, code: nextCode });
                        nextCode++;
                      }
                    }

                    toast.success("Recodificação concluída!", { id: toastId });
                  } catch (error: any) {
                    toast.error("Erro ao recodificar: " + error.message, { id: toastId });
                  }
                }} 
                handleReviewPieceCodes={() => {
                  const codes = new Map<number, string[]>();
                  const missing: string[] = [];

                  pieces.forEach(p => {
                    if (!p.code) missing.push(`Peça: ${p.name}`);
                    else {
                      const existing = codes.get(p.code) || [];
                      existing.push(`Peça: ${p.name}`);
                      codes.set(p.code, existing);
                    }
                  });

                  kits.forEach(k => {
                    if (!k.code) missing.push(`Kit: ${k.name}`);
                    else {
                      const existing = codes.get(k.code) || [];
                      existing.push(`Kit: ${k.name}`);
                      codes.set(k.code, existing);
                    }
                  });

                  const duplicates = Array.from(codes.entries()).filter(([_, items]) => items.length > 1);

                  if (duplicates.length === 0 && missing.length === 0) {
                    toast.success("Nenhum problema encontrado nos códigos!");
                  } else {
                    let msg = "";
                    if (duplicates.length > 0) {
                      msg += "Códigos duplicados encontrados:\n" + duplicates.map(([code, items]) => `Código ${code}: ${items.join(", ")}`).join("\n");
                    }
                    if (missing.length > 0) {
                      msg += (msg ? "\n\n" : "") + "Peças/Kits sem código:\n" + missing.join(", ");
                    }
                    alert(msg);
                  }
                }} 
                handleDistributePiece={async (piece: any) => {
                  const isDistributed = stores.some(s => qtyMap[`${s.id}-${piece.id}`] > 0);
                  
                  if (isDistributed) {
                    if (!confirm(`Deseja remover a peça "${piece.name}" de todas as lojas?`)) return;
                    const toastId = toast.loading("Removendo distribuição...");
                    try {
                      const distributedStores = stores.filter(s => qtyMap[`${s.id}-${piece.id}`] > 0);
                      for (const store of distributedStores) {
                        await supabase
                          .from("campaign_store_pieces")
                          .delete()
                          .eq("campaign_id", campaignId)
                          .eq("store_id", store.id)
                          .eq("piece_id", piece.id);
                      }
                      queryClient.invalidateQueries({ queryKey: ["campaign_store_pieces", campaignId] });
                      toast.success("Distribuição removida!", { id: toastId });
                    } catch (error: any) {
                      toast.error("Erro ao remover: " + error.message, { id: toastId });
                    }
                    return;
                  }

                  if (!confirm(`Deseja distribuir a peça "${piece.name}" para todas as lojas compatíveis?`)) return;
                  
                  const toastId = toast.loading("Distribuindo...");
                  try {
                    const compatibleStores = stores.filter(s => !piece.store_category || s.store_model === piece.store_category);
                    
                    const upserts = compatibleStores.map(store => ({
                      campaign_id: campaignId,
                      store_id: store.id,
                      piece_id: piece.id,
                      quantity: 1
                    }));

                    const { error } = await supabase
                      .from("campaign_store_pieces")
                      .upsert(upserts, { onConflict: "campaign_id,store_id,piece_id" });

                    if (error) throw error;
                    
                    queryClient.invalidateQueries({ queryKey: ["campaign_store_pieces", campaignId] });
                    toast.success("Distribuição concluída!", { id: toastId });
                  } catch (error: any) {
                    toast.error("Erro ao distribuir: " + error.message, { id: toastId });
                  }
                }}
                refetch={refetchPieces}
              />
            </TabsContent>
            <TabsContent value="matrix" className="h-[calc(100vh-160px)]">
              {version === "v2" ? (
                <RateioTabV2 
                  campaignId={campaignId!} clientId={clientId!} campaign={campaign} agency={agency} client={client}
                  pieces={pieces} kits={kits} kitPieces={kitPieces} stores={stores} qtyMap={matrixQtyMap}
                  canEditCampaignStores={true} 
                  activeAdjustment={activeAdjustment} 
                  hasNegotiationRateio={hasNegotiationRateio}
                  hasCampaignNegRateio={hasCampaignNegRateio}

                  winnerSupplierId={winnerSupplierId} 
                  negotiationSupplierId={negotiationSupplierId}
                  winnerSupplierName={winnerSupplierName} 
                  rateioSource={resolvedRateioSource}
                  setRateioSource={setRateioSource}
                  vigenteSource={vigenteSource} 
                  isViewingVigente={isViewingVigente}
                  handleResetNegotiationRateio={() => {}} 
                  handleCancelNegotiationRateio={() => {}}
                  isNegotiationView={false} 
                  hasAnyAdjustment={!!activeAdjustment} 
                  setActiveSection={setActiveSection}
                  srcToAdjPieceId={adjustmentRateio?.sourceToAdj}
                  adjKitPieces={adjustmentRateio?.adjKitPieces}
                  isLoadingQuantities={loadingStorePieces || fetchingStorePieces}
                />
              ) : (
                <MatrixTab 
                  campaignId={campaignId!} clientId={clientId!} campaign={campaign} agency={agency} client={client}
                  pieces={pieces} kits={kits} kitPieces={kitPieces} stores={stores} qtyMap={matrixQtyMap}
                  canEditCampaignStores={true} 
                  activeAdjustment={activeAdjustment} 
                  hasNegotiationRateio={hasNegotiationRateio}
                  winnerSupplierId={winnerSupplierId} 
                  winnerSupplierName={winnerSupplierName} 
                  rateioSource={resolvedRateioSource}
                  setRateioSource={setRateioSource}
                  vigenteSource={vigenteSource} 
                  isViewingVigente={isViewingVigente}
                  handleResetNegotiationRateio={() => {}} 
                  handleCancelNegotiationRateio={() => {}}
                  isNegotiationView={false} 
                  hasAnyAdjustment={!!activeAdjustment} 
                  setActiveSection={setActiveSection}
                />
              )}
            </TabsContent>
            <TabsContent value="people">
              {isAdminOrMaster ? (
                <Suspense fallback={<div className="p-8 text-center text-muted-foreground italic">Carregando aba...</div>}>
                  <CampaignPeopleTab campaignId={campaignId!} />
                </Suspense>
              ) : (
                <div className="p-8 text-center text-muted-foreground">{t("people.restricted", "Acesso restrito a Admin e Master")}</div>
              )}
            </TabsContent>
            {hasModule("adjustments") && (
              <TabsContent value="adjustments">
                <Suspense fallback={<div className="p-8 text-center text-muted-foreground italic">Carregando aba...</div>}>
                  <ApprovalsTab 
                    campaignId={campaignId!} campaignName={campaign.name} pieces={pieces}
                    kits={kits} kitPieces={kitPieces} storePieces={storePieces} stores={stores}
                    agencyName={agency?.name || ""} clientName={client?.name || ""}
                    currencyCode="BRL" isAdminOrMaster={isAdminOrMaster}
                    winnerSupplierId={winnerSupplierId}
                    hasNegotiationRateio={hasNegotiationRateio}
                    onBackToBudgets={() => setActiveSection("budgets")}
                  />
                </Suspense>
              </TabsContent>
            )}
            <TabsContent value="budgets">
              <BudgetTab 
                campaignId={campaignId!} clientId={clientId!} agencyId={agencyId!}
                campaignName={campaign.name} agencyName={agency?.name || ""}
                pieces={pieces} kits={kits} kitPieces={kitPieces} qtyMap={qtyMap}
                stores={stores} isAdmin={isAdmin}
                campaign={campaign}
              />

            </TabsContent>


            <Suspense fallback={<div className="p-8 text-center text-muted-foreground italic">Carregando aba...</div>}>
              {lalPerms.ocorrencias?.canView && (
                <TabsContent value="occurrences">
                  <OccurrencesTab 
                    campaignId={campaignId!} 
                    clientId={clientId!} 
                    lalPerms={lalPerms} 
                  />
                </TabsContent>
              )}
              {hasModule("scheduling") && (
                <TabsContent value="scheduling">
                  <SchedulingTab 
                    campaignId={campaignId!} stores={stores} canEdit={true}
                    agencyName={agency?.name || ""} clientName={client?.name || ""} 
                    campaignName={campaign.name} clientId={clientId!} 
                  />
                </TabsContent>
              )}
              {hasModule("installations") && (
                <TabsContent value="installations">
                  <InstallationsTab 
                    campaignId={campaignId!} campaignName={campaign.name} stores={stores}
                    canEdit={true} clientId={clientId!} agencyName={agency?.name || ""}
                    clientName={client?.name || ""}
                    focusStoreId={new URLSearchParams(location.search).get("store")}
                  />
                </TabsContent>
              )}
              <TabsContent value="approvals">
                <ApprovalsTab 
                  campaignId={campaignId!} campaignName={campaign.name} pieces={pieces}
                  kits={kits} kitPieces={kitPieces} storePieces={storePieces} stores={stores}
                  agencyName={agency?.name || ""} clientName={client?.name || ""}
                  currencyCode="BRL" isAdminOrMaster={isAdminOrMaster}
                />
              </TabsContent>
              {hasModule("stores") && (
                <TabsContent value="stores">
                  <StoresTab 
                    campaignId={campaignId!} clientId={clientId!} allStores={allStores} stores={stores}
                    canEditStores={true} canEditCampaignStores={true} isLimitedMode={isLimitedMode}
                    onOpenEditStore={() => {}} agencyName={agency?.name || ""} clientName={client?.name || ""}
                    pieces={pieces}
                    storePieces={storePieces}
                    kits={kits}
                    kitPieces={kitPieces}
                  />
                </TabsContent>
              )}
              <TabsContent value="history">
                <HistoryTab campaignId={campaignId!} />
              </TabsContent>
              {hasModule("mockup") && (
                <TabsContent value="mockup">
                  <MockupTab 
                    campaignId={campaignId!} campaignName={campaign.name} 
                    pieces={pieces} kits={kits} kitPieces={kitPieces} 
                  />
                </TabsContent>
              )}
              {hasModule("loja_a_loja") && (
                <TabsContent value="loja_a_loja">
                  <LojaALojaTab campaignId={campaignId!} clientId={clientId!} lalPerms={lalPerms} />
                </TabsContent>
              )}
              {hasModule("briefing") && (
                <TabsContent value="briefing">
                  <BriefingTab campaignId={campaignId!} />
                </TabsContent>
              )}
            </Suspense>
          </TabErrorBoundary>

        </Tabs>
      </div>
    </AppLayout>
  );
};

export default CampaignDetail;
