import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import EmptyState from "@/components/EmptyState";
import { CardSkeleton } from "@/components/CardSkeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Schedule, ApprovalStatusValue } from "@/types/schedule";
import { useCampaignSchedules } from "@/hooks/useCampaignSchedules";
import { useOccurrenceStatusSync } from "@/hooks/useOccurrenceStatusSync";
import { useScheduleInheritance } from "@/hooks/useScheduleInheritance";
import { buildContactsByStoreMap } from "@/lib/storeHelpers";
import { isResolvedStatus } from "@/lib/occurrenceHelpers";
import { type ClientStore, useCampaignDeliveryOverrides } from "@/hooks/useMultiClientData";
import { effectiveDeliveryType, hasInstallation } from "@/lib/deliveryType";
import { getStateColor } from "@/lib/stateColors";
import { useStoreContactsByClient, useStoreContactRoles, type StoreContact, type StoreContactRole } from "@/hooks/useStoreContacts";
import { useClientPermission } from "@/hooks/useClientPermission";
import { Input } from "@/components/ui/input";
import DebouncedInput from "@/components/DebouncedInput";
import CopyOsButton from "@/components/CopyOsButton";
import OsFileUpload from "@/components/OsFileUpload";
import CopyTeamButton from "@/components/CopyTeamButton";

import ScheduleHistorySheet from "@/components/ScheduleHistorySheet";
import ActivityLogPanel from "@/components/ActivityLogPanel";

import { useUserRole } from "@/hooks/useUserRole";
import { useLogActivity } from "@/hooks/useActivityLogs";
import { useLogCampaignActivity } from "@/hooks/useCampaignActivityLog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Search, CalendarIcon, Clock, FileText, Sun, Moon, HelpCircle, Download, Users, MessageCircle, Phone, Mail, AlertTriangle, Wrench, CheckCircle2, AlertCircle, History, ClipboardList, Lock, LockOpen, ChevronDown, ChevronUp, SlidersHorizontal, MoreHorizontal, RefreshCw, LayoutGrid, List as ListIcon, ArrowUp, ArrowDown, FileSpreadsheet } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import { useFormatters } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { buildRescheduleToggleUpdates } from "@/lib/scheduleHelpers";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import * as XLSX from "xlsx";
import { downloadWorkbook } from "@/lib/downloadWorkbook";
import { buildExportFileName } from "@/lib/exportFileName";
import { exportSchedulePdf } from "@/lib/exportSchedulePdf";
import { exportTeamsByStore } from "@/lib/exportTeamsByStore";
import { exportTeamDetail } from "@/lib/exportTeamDetail";
import InstallationTeamDialog, {
  useInstallationTeams,
  useAllTeamMembers,
  useAllTeamVehicles,
  isTeamIncomplete,
  TeamCardContent,
  type InstallationTeam,
  type TeamMember,
  type TeamVehicle,
} from "@/components/InstallationTeamDialog";
import ViewTeamsDialog from "@/components/ViewTeamsDialog";
import ImportExecutionDialog from "@/components/ImportExecutionDialog";

export type SchedulingInitialFilter = { type: "summary"; value: "scheduled" };

const PREFERENCE_EDITOR_USER_ID = "830298f6-782e-40be-8138-67fba82e96a2";

interface SchedulingTabProps {
  campaignId: string;
  stores: ClientStore[];
  canEdit: boolean;
  agencyName: string;
  clientName: string;
  campaignName: string;
  clientId: string;
  agencyId?: string;
  initialFilter?: SchedulingInitialFilter | null;
  onInitialFilterApplied?: () => void;
}

function buildWhatsAppUrl(phone: string, contactName: string, agencyName: string, clientName: string, campaignName: string, date: string | null, time: string | null, messageTemplate?: string, storeName?: string, fmt?: any) {
  const firstName = contactName.split(" ")[0];
  const agencyFirst = agencyName.split(" ")[0];
  const clientFirst = clientName.split(" ")[0];
  const dateStr = date ? (fmt ? fmt.dateShort(new Date(date + "T12:00:00")) : format(new Date(date + "T12:00:00"), "dd/MM/yyyy")) : "(data a definir)";
  const timeStr = time || "(horário a definir)";

  const message = messageTemplate
    ? messageTemplate
        .replace(/\{name\}/g, firstName)
        .replace(/\{store\}/g, storeName || "")
        .replace(/\{agency\}/g, agencyFirst)
        .replace(/\{client\}/g, clientFirst)
        .replace(/\{campaign\}/g, campaignName)
        .replace(/\{date\}/g, dateStr)
        .replace(/\{time\}/g, timeStr)
    : `Olá 😊\n\nSomos da ${agencyFirst}, responsáveis pelo agendamento das instalações da Campanha ${clientFirst} - ${campaignName}.\n\nGostaríamos de solicitar a autorização para seguir com a instalação da campanha, que está prevista para o dia ${dateStr} às ${timeStr}.\n\nPode, por gentileza, verificar com o shopping a liberação o quanto antes?\n\nAgradecemos imensamente sua colaboração e aguardamos o retorno dessa mensagem com a autorização/OS para a instalação.\n\nFicamos à disposição! 🙏🏼`;

  const digits = phone.replace(/\D/g, "");
  const fullNumber = digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

const SchedulingTab = ({ campaignId, stores, canEdit, agencyName, clientName, campaignName, clientId, agencyId, initialFilter, onInitialFilterApplied }: SchedulingTabProps) => {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const PREFERENCE_OPTIONS = useMemo(() => [
    { value: "not_informed", label: t("scheduling.notInformed"), icon: HelpCircle },
    { value: "morning", label: t("scheduling.morning"), icon: Sun },
    { value: "night", label: t("scheduling.night"), icon: Moon },
    { value: "both", label: t("scheduling.both"), icon: HelpCircle },
  ], [t]);

  const { data: inheritanceData, isLoading: isLoadingInheritance } = useScheduleInheritance(clientId, campaignId);
  const [inheritanceDismissed, setInheritanceDismissed] = useState(false);

  // Preference label with inheritance hint
  const getPrefLabel = (storeId: string, val: string | null) => {
    const opt = PREFERENCE_OPTIONS.find((o) => o.value === (val || "not_informed"));
    const label = opt?.label || t("scheduling.notInformed");
    
    // If not informed in current but available in inheritance
    if ((!val || val === "not_informed") && inheritanceData?.preferencesMap?.[storeId]) {
      const inheritedVal = inheritanceData.preferencesMap[storeId];
      const inheritedOpt = PREFERENCE_OPTIONS.find(o => o.value === inheritedVal);
      return `${label} (${t("scheduling.inherited", "Sugerido")}: ${inheritedOpt?.label})`;
    }
    
    return label;
  };
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterState, setFilterState] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [teamDialogInitialId, setTeamDialogInitialId] = useState<string | null>(null);
  const [viewTeamsOpen, setViewTeamsOpen] = useState(false);
  const [importExecutionOpen, setImportExecutionOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [listSort, setListSort] = useState<{ key: 'name' | 'state' | 'city' | 'date' | 'team'; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
  const [filterApproval, setFilterApproval] = useState("");
  
  const [filterDate, setFilterDate] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterTeam, setFilterTeam] = useState("");
  const [filterPreference, setFilterPreference] = useState("");
  const [filterResponsibility, setFilterResponsibility] = useState("");
  const [filterLocked, setFilterLocked] = useState("");
  const [filterReschedule, setFilterReschedule] = useState("");
  const [filterModel, setFilterModel] = useState("");
  const [summaryFilter, setSummaryFilter] = useState<"" | "total" | "scheduled" | "noDate" | "approved" | "withTeam" | "withReschedule" | "withOccurrence" | "noOs">("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyStoreId, setHistoryStoreId] = useState("");
  const [historyStoreName, setHistoryStoreName] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [logStoreId, setLogStoreId] = useState("");
  const [logStoreName, setLogStoreName] = useState("");
  const { user } = useAuth();
  const { isAdminOrMaster } = useUserRole();
  const { data: canImportExecution = false } = useQuery({
    queryKey: ["can-import-execution", user?.id, campaignId],
    enabled: !!user?.id && !!campaignId,
    queryFn: async () => {
      if (!user?.id) return false;
      const { data, error } = await supabase.rpc("has_campaign_category_permission", { _user_id: user.id, _campaign_id: campaignId, _permission: "edit_schedules" });
      if (error) throw error;
      return data === true;
    },
  });
  const canEditPreference = isAdminOrMaster || user?.id === PREFERENCE_EDITOR_USER_ID;

  // Apply pre-set filter from external navigation (e.g. Status dashboard)
  useEffect(() => {
    if (!initialFilter) return;
    if (initialFilter.type === "summary") {
      setSummaryFilter(initialFilter.value);
    }
    onInitialFilterApplied?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFilter]);
  const { hasPermission: canLockCards } = useClientPermission(clientId, "can_lock_cards");
  const logActivity = useLogActivity();
  const logCampaignActivity = useLogCampaignActivity();
  const [lockLoading, setLockLoading] = useState<Record<string, boolean>>({});
  const [bulkLockLoading, setBulkLockLoading] = useState(false);
  const [expandedOriginal, setExpandedOriginal] = useState<Record<string, boolean>>({});
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const toggleCardExpanded = (storeId: string) => {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(storeId)) next.delete(storeId);
      else next.add(storeId);
      return next;
    });
  };


  // Fetch all contacts for the client
  const { data: allContacts = [] } = useStoreContactsByClient(clientId);
  const { data: contactRoles = [] } = useStoreContactRoles(clientId);

  // Fetch teams
  const { data: teams = [] } = useInstallationTeams(campaignId);
  const { overrides: deliveryOverrides } = useCampaignDeliveryOverrides(campaignId);
  const { data: allMembersMap = {} } = useAllTeamMembers(campaignId);
  const { data: allVehiclesMap = {} } = useAllTeamVehicles(campaignId);

  const teamMap = useMemo(() => {
    const map: Record<string, InstallationTeam> = {};
    teams.forEach((t) => { map[t.id] = t; });
    return map;
  }, [teams]);

  const roleMap = useMemo(() => {
    const map: Record<string, string> = {};
    contactRoles.forEach((r) => { map[r.id] = r.name; });
    return map;
  }, [contactRoles]);

  const contactsByStore = useMemo(() => buildContactsByStoreMap(allContacts), [allContacts]);

  // Fetch WhatsApp scheduling message template
  const { data: schedulingMsgTemplate } = useQuery({
    queryKey: ["system_message", "whatsapp_scheduling_authorization"],
    queryFn: async () => {
      const { data } = await supabase
        .from("system_messages")
        .select("content")
        .eq("key", "whatsapp_scheduling_authorization")
        .is("agency_id", null)
        .maybeSingle();
      return data?.content as string | undefined;
    },
  });

  // Shared hooks for schedules and occurrence status sync
  const { schedules, scheduleMap, reinstallsByStore } = useCampaignSchedules(campaignId);
  const { storeOccurrenceStatus } = useOccurrenceStatusSync(campaignId);


  // Check if current campaign has any preferences set
  const hasCurrentPreferences = useMemo(() => {
    return schedules.some(s => s.installation_preference && s.installation_preference !== "not_informed");
  }, [schedules]);

  const showInheritanceBanner = canEditPreference && !!inheritanceData?.hasPreferences && !hasCurrentPreferences && !inheritanceDismissed;

  // Apply inherited preferences when banner is shown (or automatically if requested)
  const applyInheritedPreferences = () => {
    if (!canEditPreference || !inheritanceData?.preferencesMap) return;
    
    // We only apply for stores that don't have a preference yet
    Object.entries(inheritanceData.preferencesMap).forEach(([storeId, preference]) => {
      const current = scheduleMap[storeId];
      if (!current || !current.installation_preference || current.installation_preference === "not_informed") {
        upsertSchedule.mutate({
          campaign_id: campaignId,
          store_id: storeId,
          installation_preference: preference,
        });
      }
    });
    setInheritanceDismissed(true);
    toast.success(t("scheduling.inheritedSuccess", "Preferências herdadas com sucesso!"));
  };

  const clearInheritedPreferences = () => {
    if (!canEditPreference) return;
    schedules.forEach(s => {
      if (s.installation_preference && s.installation_preference !== "not_informed") {
        upsertSchedule.mutate({
          campaign_id: campaignId,
          store_id: s.store_id,
          installation_preference: "not_informed",
        });
      }
    });
    setInheritanceDismissed(true);
  };

  // Upsert schedule
  const upsertSchedule = useMutation({
    mutationFn: async (payload: {
      campaign_id: string;
      store_id: string;
      [key: string]: any;
    }) => {
      const payloadWithSeq = { reinstall_seq: 0, ...payload };
      const { data, error } = await supabase
        .from("campaign_schedules")
        .upsert(payloadWithSeq, { onConflict: "campaign_id,store_id,reinstall_seq" })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign_schedules", campaignId] });
    },
    onError: () => toast.error(t("scheduling.errorSaving")),
  });

  const states = useMemo(() => {
    const set = new Set(stores.map((s) => s.state).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [stores]);

  const cities = useMemo(() => {
    let filtered = stores;
    if (filterState) filtered = filtered.filter((s) => s.state === filterState);
    const set = new Set(filtered.map((s) => s.city).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [stores, filterState]);

  const storeModels = useMemo(() => {
    const set = new Set(stores.map((s) => s.store_model).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [stores]);

  const filteredStores = useMemo(() => {
    // Só lojas com instalação NESTA campanha (Frete + Instalação ou Só instalação).
    let result = stores.filter((s) => hasInstallation(effectiveDeliveryType(s, deliveryOverrides)));
    if (filterState) result = result.filter((s) => s.state === filterState);
    if (filterCity) result = result.filter((s) => s.city === filterCity);
    if (filterModel) result = result.filter((s) => s.store_model === filterModel);
    if (searchTerm) {
      const q = searchTerm.toLowerCase().trim();
      result = result.filter((s) =>
        Object.values(s).some(val => 
          (typeof val === 'string' || typeof val === 'number') && 
          val.toString().toLowerCase().includes(q)
        )
      );
    }
    if (filterApproval) {
      result = result.filter((s) => {
        const sch = scheduleMap[s.id];
        const isResch = !!sch?.reschedule_enabled;
        const storeStatus = isResch ? (sch?.reschedule_store_approval_status ?? "under_review") : (sch?.store_approval_status ?? "under_review");
        const teamStatus = isResch ? (sch?.reschedule_team_approval_status ?? "under_review") : (sch?.team_approval_status ?? "under_review");
        const effOs = isResch ? sch?.reschedule_os : sch?.installation_os;
        if (filterApproval === "approved") return storeStatus === "approved" && teamStatus === "approved";
        if (filterApproval === "pending") return storeStatus !== "approved" || teamStatus !== "approved";
        if (filterApproval === "rejected") return storeStatus === "rejected" || teamStatus === "rejected";
        if (filterApproval === "missing_os") return storeStatus === "approved" && teamStatus === "approved" && !effOs;
        return true;
      });
    }
    if (filterDate) {
      result = result.filter((s) => {
        const sch = scheduleMap[s.id];
        const effDate = sch?.reschedule_enabled ? sch?.reschedule_date : sch?.scheduled_date;
        return effDate === filterDate;
      });
    }
    if (filterPeriod) {
      result = result.filter((s) => {
        const sch = scheduleMap[s.id];
        const time = sch?.reschedule_enabled ? sch?.reschedule_time : sch?.scheduled_time;
        if (!time) return false;
        const hour = parseInt(time.split(":")[0], 10);
        if (filterPeriod === "morning") return hour >= 1 && hour <= 11;
        if (filterPeriod === "afternoon") return hour >= 12 && hour <= 17;
        if (filterPeriod === "night") return hour >= 18 && hour <= 23;
        return true;
      });
    }
    if (filterTeam) {
      if (filterTeam === "no_team") {
        result = result.filter((s) => !scheduleMap[s.id]?.team_id);
      } else {
        result = result.filter((s) => scheduleMap[s.id]?.team_id === filterTeam);
      }
    }
    if (filterPreference) {
      result = result.filter((s) => {
        const pref = scheduleMap[s.id]?.installation_preference ?? "not_informed";
        return pref === filterPreference;
      });
    }
    if (filterResponsibility) {
      result = result.filter((s) => {
        const resp = scheduleMap[s.id]?.responsibility ?? "team";
        return resp === filterResponsibility;
      });
    }
    if (filterLocked === "locked") {
      result = result.filter((s) => !!scheduleMap[s.id]?.locked);
    } else if (filterLocked === "unlocked") {
      result = result.filter((s) => !scheduleMap[s.id]?.locked);
    }
    if (filterReschedule === "yes") {
      result = result.filter((s) => !!scheduleMap[s.id]?.reschedule_enabled);
    } else if (filterReschedule === "no") {
      result = result.filter((s) => !scheduleMap[s.id]?.reschedule_enabled);
    }
    return result.sort((a, b) => (a.state || "").localeCompare(b.state || "") || a.name.localeCompare(b.name));
  }, [stores, filterState, filterCity, filterModel, searchTerm, filterApproval, filterDate, filterPeriod, filterTeam, filterPreference, filterResponsibility, filterLocked, filterReschedule, scheduleMap, deliveryOverrides]);

  // Apply summary filter on top of filteredStores
  const displayedStores = useMemo(() => {
    if (!summaryFilter || summaryFilter === "total") return filteredStores;
    return filteredStores.filter((s) => {
      const sch = scheduleMap[s.id];
      const occ = storeOccurrenceStatus[s.id];
      const effDate = sch?.reschedule_enabled ? sch?.reschedule_date : sch?.scheduled_date;
      switch (summaryFilter) {
        case "scheduled": return !!effDate;
        case "noDate": return !effDate;
        case "approved": return sch?.store_approval_status === "approved" && sch?.team_approval_status === "approved";
        case "withTeam": return !!sch?.team_id;
        case "withReschedule": return !!sch?.reschedule_enabled;
        case "withOccurrence": return occ?.hasOccurrence && !occ.allResolved;
        case "noOs": return !sch?.installation_os?.trim();
        default: return true;
      }
    });
  }, [filteredStores, summaryFilter, scheduleMap, storeOccurrenceStatus]);


  const fieldLabels: Record<string, string> = {
    scheduled_date: t("common.date"),
    scheduled_time: t("common.time"),
    installation_os: t("scheduling.installationOs"),
    installation_os_file_url: `${t("scheduling.installationOs")} (arquivo)`,
    installation_preference: t("scheduling.preferenceLabel"),
    team_id: t("scheduling.team"),
    store_approval_status: t("scheduling.storeApproval"),
    team_approval_status: t("scheduling.teamApproval"),
    responsibility: t("scheduling.responsibleLabel"),
    suggested_date: t("scheduling.suggestedDate"),
    suggested_time: t("scheduling.suggestedTime"),
    reschedule_enabled: t("scheduling.reschedule"),
    reschedule_date: `${t("common.date")} (${t("scheduling.reschedule")})`,
    reschedule_time: `${t("common.time")} (${t("scheduling.reschedule")})`,
    reschedule_os: `OS (${t("scheduling.reschedule")})`,
    reschedule_preference: `${t("scheduling.preferenceLabel")} (${t("scheduling.reschedule")})`,
    reschedule_store_approval_status: `${t("scheduling.storeApproval")} (${t("scheduling.reschedule")})`,
    reschedule_team_approval_status: `${t("scheduling.teamApproval")} (${t("scheduling.reschedule")})`,
    reschedule_responsibility: `${t("scheduling.responsibleLabel")} (${t("scheduling.reschedule")})`,
    reschedule_suggested_date: `${t("scheduling.suggestedDate")} (${t("scheduling.reschedule")})`,
    reschedule_suggested_time: `${t("scheduling.suggestedTime")} (${t("scheduling.reschedule")})`,
    reschedule_suggested_date_2: `${t("scheduling.suggestedDate2")} (${t("scheduling.reschedule")})`,
    reschedule_suggested_time_2: `${t("scheduling.suggestedTime2")} (${t("scheduling.reschedule")})`,
  };

  const handleFieldChange = (storeId: string, field: string, value: any) => {
    const existing = scheduleMap[storeId];
    const storeName = stores.find(s => s.id === storeId)?.name || storeId;
    const label = fieldLabels[field] || field;
    const oldVal = existing ? (existing as any)[field] : null;
    logActivity.mutate({
      campaign_id: campaignId,
      store_id: storeId,
      module: "scheduling",
      action: `Alterou "${label}"`,
      details: `${oldVal ?? "(vazio)"} → ${value ?? "(vazio)"}`,
    });

    // Determine campaign activity action type
    const isApprovalField = field.includes("approval_status");
    if (isApprovalField) {
      const isStore = field.includes("store");
      const actionType = value === "approved"
        ? (isStore ? "aprovacao_lojista" : "aprovacao_equipe")
        : value === "rejected"
          ? (isStore ? "recusa_lojista" : "recusa_equipe")
          : null;
      if (actionType) {
        logCampaignActivity.mutate({
          campaign_id: campaignId,
          store_id: storeId,
          actor_type: "user",
          action: actionType,
          description: `${isStore ? "Aprovação lojista" : "Aprovação equipe"}: ${value === "approved" ? "aprovado" : "recusado"} — ${storeName}`,
        });

        // Dispatch in-app notification
        if (agencyId) {
          const titleMap: Record<string, string> = {
            aprovacao_lojista: "Lojista aprovou o agendamento",
            recusa_lojista: "Lojista recusou o agendamento",
            aprovacao_equipe: "Equipe aprovou o agendamento",
            recusa_equipe: "Equipe recusou o agendamento",
          };
          const bodyMap: Record<string, string> = {
            aprovacao_lojista: `${storeName} aprovou o agendamento`,
            recusa_lojista: `${storeName} recusou o agendamento — verifique e remarque`,
            aprovacao_equipe: `Equipe confirmou o agendamento de ${storeName}`,
            recusa_equipe: `Equipe recusou o agendamento de ${storeName} — verifique`,
          };
          import("@/lib/criarNotificacao").then(({ criarNotificacao }) => {
            criarNotificacao({
              agency_id: agencyId,
              campaign_id: campaignId,
              store_id: storeId,
              client_id: clientId,
              type: actionType!,
              title: titleMap[actionType!] || actionType!,
              body: bodyMap[actionType!] || storeName,
              action_url: `/campanhas/${campaignId}/agendamento`,
            }).catch((e) => console.error("[notificacao]", e));
          }).catch((e) => console.error("[notificacao]", e));
        }
      }
    } else if (field === "scheduled_date" || field === "reschedule_date") {
      logCampaignActivity.mutate({
        campaign_id: campaignId,
        store_id: storeId,
        actor_type: "user",
        action: field === "scheduled_date" ? "agendamento_criado" : "agendamento_alterado",
        description: `Agendamento ${field === "reschedule_date" ? "reagendado" : "definido"} para ${storeName}: ${value}`,
      });
    }

    let extraFields: Record<string, any> = {};

    if (field === "scheduled_date" || field === "scheduled_time") {
      const nextDate = field === "scheduled_date" ? value : (existing?.scheduled_date ?? null);
      const nextTime = field === "scheduled_time" ? value : (existing?.scheduled_time ?? null);
      if (!nextDate || !nextTime) {
        extraFields = {
          store_approval_status: "under_review",
          team_approval_status: "under_review",
          store_approved: false,
          team_approved: false,
          store_approved_at: null,
          team_approved_at: null,
          responsibility: "team",
          responsibility_at: null,
        };
      }
    }

    if (field === "reschedule_date" || field === "reschedule_time") {
      const nextDate = field === "reschedule_date" ? value : (existing?.reschedule_date ?? null);
      const nextTime = field === "reschedule_time" ? value : (existing?.reschedule_time ?? null);
      if (!nextDate || !nextTime) {
        extraFields = {
          reschedule_store_approval_status: "under_review",
          reschedule_team_approval_status: "under_review",
          reschedule_store_approved_at: null,
          reschedule_team_approved_at: null,
          reschedule_responsibility: "team",
          reschedule_responsibility_at: null,
        };
      }
    }

    upsertSchedule.mutate({
      campaign_id: campaignId,
      store_id: storeId,
      scheduled_date: existing?.scheduled_date ?? null,
      scheduled_time: existing?.scheduled_time ?? null,
      installation_os: existing?.installation_os ?? null,
      installation_os_file_url: existing?.installation_os_file_url ?? null,
      installation_preference: existing?.installation_preference ?? "not_informed",
      team_id: existing?.team_id ?? null,
      store_approved: existing?.store_approved ?? false,
      team_approved: existing?.team_approved ?? false,
      store_approval_status: existing?.store_approval_status ?? "under_review",
      team_approval_status: existing?.team_approval_status ?? "under_review",
      responsibility: existing?.responsibility ?? "team",
      store_approved_at: existing?.store_approved_at ?? null,
      team_approved_at: existing?.team_approved_at ?? null,
      responsibility_at: existing?.responsibility_at ?? null,
      suggested_date: existing?.suggested_date ?? null,
      suggested_time: existing?.suggested_time ?? null,
      ...extraFields,
      ...(typeof field === "string" ? { [field]: value } : {}),
    });
  };

  const formatFieldValue = (field: string, value: any, storeId?: string): string => {
    if (value === null || value === undefined || value === "") return `(${t("common.none")})`;
    if (field === "store_approval_status" || field === "team_approval_status" || field === "reschedule_store_approval_status" || field === "reschedule_team_approval_status") {
      if (value === "approved") return t("scheduling.approved");
      if (value === "rejected") return t("scheduling.rejected");
      if (value === "under_review") return t("scheduling.underReview");
      if (value === "pending") return t("filters.unchecked");
      return String(value);
    }
    if (field === "responsibility" || field === "reschedule_responsibility") {
      if (value === "team") return t("scheduling.teamLabel");
      if (value === "client") return t("scheduling.client");
      return String(value);
    }
    if (field === "installation_preference" || field === "reschedule_preference") return getPrefLabel(storeId || "", value);
    if (field === "team_id") {
      const team = value ? teamMap[value] : null;
      return team?.name || `(${t("common.none")})`;
    }
    if ((field === "scheduled_date" || field === "suggested_date" || field === "suggested_date_2" || field === "reschedule_date" || field === "reschedule_suggested_date" || field === "reschedule_suggested_date_2") && value) {
      try { return fmt.date(new Date(value + "T12:00:00")); } catch { return String(value); }
    }
    if (field === "store_approved" || field === "team_approved") return value ? t("common.yes") : t("common.no");
    if (field === "reschedule_enabled") return value ? t("common.yes") : t("common.no");
    return String(value);
  };

  const handleMultiFieldChange = (storeId: string, fields: Record<string, any>) => {
    const existing = scheduleMap[storeId];

    const loggableFields: Record<string, string> = {
      ...fieldLabels,
      suggested_date_2: t("scheduling.suggestedDate2"),
      suggested_time_2: t("scheduling.suggestedTime2"),
      store_approved: t("scheduling.storeApproval"),
      team_approved: t("scheduling.teamApproval"),
    };
    const skipFields = ["store_approved_at", "team_approved_at", "responsibility_at", "store_approved", "team_approved", "reschedule_store_approved_at", "reschedule_team_approved_at", "reschedule_responsibility_at"];
    const changedDetails: string[] = [];
    for (const [key, newVal] of Object.entries(fields)) {
      if (skipFields.includes(key)) continue;
      const label = loggableFields[key];
      if (!label) continue;
      const oldVal = existing ? (existing as any)[key] : null;
      if (oldVal === newVal) continue;
        changedDetails.push(`${label}: ${formatFieldValue(key, oldVal, storeId)} → ${formatFieldValue(key, newVal, storeId)}`);
    }
    if (changedDetails.length > 0) {
      logActivity.mutate({
        campaign_id: campaignId,
        store_id: storeId,
        module: "scheduling",
        action: changedDetails.length === 1 ? `${t("common.edit")} "${changedDetails[0].split(":")[0]}"` : t("common.edit"),
        details: changedDetails.join("\n"),
      });
    }

    upsertSchedule.mutate({
      campaign_id: campaignId,
      store_id: storeId,
      scheduled_date: existing?.scheduled_date ?? null,
      scheduled_time: existing?.scheduled_time ?? null,
      installation_os: existing?.installation_os ?? null,
      installation_os_file_url: existing?.installation_os_file_url ?? null,
      installation_preference: existing?.installation_preference ?? "not_informed",
      team_id: existing?.team_id ?? null,
      store_approved: existing?.store_approved ?? false,
      team_approved: existing?.team_approved ?? false,
      store_approval_status: existing?.store_approval_status ?? "under_review",
      team_approval_status: existing?.team_approval_status ?? "under_review",
      responsibility: existing?.responsibility ?? "team",
      store_approved_at: existing?.store_approved_at ?? null,
      team_approved_at: existing?.team_approved_at ?? null,
      responsibility_at: existing?.responsibility_at ?? null,
      suggested_date: existing?.suggested_date ?? null,
      suggested_time: existing?.suggested_time ?? null,
      ...fields,
    });
  };

  const buildAddress = (s: ClientStore) => {
    const parts = [s.street, s.number, s.complement, s.neighborhood, s.city, s.state, s.zip_code].filter(Boolean);
    return parts.join(", ") || t("common.addressNotInformed");
  };

  const prefLabel = (val: string | null) => {
    const opt = PREFERENCE_OPTIONS.find((o) => o.value === val);
    return opt?.label || t("scheduling.notInformed");
  };

  const approvalLabel = (val: ApprovalStatusValue | undefined) => {
    if (val === "approved") return t("scheduling.approved");
    if (val === "rejected") return t("scheduling.rejected");
    return t("scheduling.underReview");
  };

  const handleExport = () => {
    const rows = displayedStores.map((store) => {
      const schedule = scheduleMap[store.id];
      const team = schedule?.team_id ? teamMap[schedule.team_id] : null;
      return {
        [t("common.code")]: store.store_code || "",
        [t("modules.stores")]: store.name,
        [t("stores.state")]: store.state || "",
        [t("stores.city")]: store.city || "",
        [t("stores.neighborhood")]: store.neighborhood || "",
        [t("common.address")]: store.street || "",
        [t("stores.number")]: store.number || "",
        [t("stores.complement")]: store.complement || "",
        "CEP": store.zip_code || "",
        [t("common.contact")]: store.manager_name || "",
        [t("common.phone")]: store.phone || "",
        "E-mail": store.email || "",
        [t("scheduling.scheduledDate")]: schedule?.scheduled_date ? fmt.dateShort(new Date(schedule.scheduled_date + "T12:00:00")) : "",
        [t("common.time")]: schedule?.scheduled_time || "",
        "OS Instalação": schedule?.installation_os || "",
        [t("scheduling.preferenceLabel")]: getPrefLabel(store.id, schedule?.installation_preference ?? null),
        [t("scheduling.team")]: team?.name || "",
        [t("scheduling.storeApproval")]: approvalLabel(schedule?.store_approval_status as ApprovalStatusValue | undefined),
        [t("scheduling.teamApproval")]: approvalLabel(schedule?.team_approval_status as ApprovalStatusValue | undefined),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, t("scheduling.title"));
    XLSX.writeFile(wb, buildExportFileName(`Agendamento_${campaignName}`, { agencyName, clientName }));
    toast.success(t("common.spreadsheetExported"));
  };

  const handleExportCronogramaPdf = () => {
    const n = exportSchedulePdf({
      stores: displayedStores,
      scheduleMap,
      fileName: buildExportFileName(`Cronograma_${campaignName}`, { agencyName, clientName, extension: "pdf" }),
      clientName, campaignName, agencyName,
    });
    if (n === 0) { toast.error("Nenhum agendamento com data para exportar."); return; }
    toast.success("Cronograma (PDF) gerado.");
  };

  const handleExportTeams = () => {
    if (teams.length === 0) {
      toast.error(t("scheduling.noTeamsToExport"));
      return;
    }

    const wb = XLSX.utils.book_new();
    const sheetData: (string | number)[][] = [];

    teams.forEach((team, teamIndex) => {
      const members = allMembersMap[team.id] || [];
      const vehicles = allVehiclesMap[team.id] || [];
      const incomplete = isTeamIncomplete(members);

      if (teamIndex > 0) sheetData.push([]);

      sheetData.push([
        `${t("scheduling.team")}: ${team.name}`,
        "",
        "",
        `${members.length}`,
        `${vehicles.length}`,
        incomplete ? t("scheduling.teamIncomplete") : "✓",
      ]);

      if (members.length > 0) {
        sheetData.push([t("scheduling.team"), t("common.name"), "RG", "CPF", "RU", t("common.phone")]);
        members.forEach((m: TeamMember) => {
          const isRU = !!(m as any).is_unified_doc;
          sheetData.push(["", m.name, isRU ? "" : (m.rg || ""), isRU ? "" : (m.cpf || ""), isRU ? (m.cpf || "") : "", m.phone || ""]);
        });
      }

      if (vehicles.length > 0) {
        sheetData.push([t("common.details"), t("common.name"), "", "", "", ""]);
        vehicles.forEach((v: TeamVehicle) => {
          sheetData.push(["", v.name || "", v.brand || "", v.color || "", v.plate || "", ""]);
        });
      }
    });

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    ws["!cols"] = [{ wch: 14 }, { wch: 30 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws, t("scheduling.teams"));

    downloadWorkbook(wb, buildExportFileName(`Equipes_${campaignName}`, { agencyName, clientName }));
    toast.success(t("scheduling.teamsExported"));
  };

  // New sheet: one block per store with the assigned team + support ("apoio") teams
  const handleExportTeamsByStore = async () => {
    if (stores.length === 0) {
      toast.error(t("scheduling.noTeamsToExport"));
      return;
    }
    try {
      await exportTeamsByStore({
        fileName: buildExportFileName(`Equipes_Por_Loja_${campaignName}`, { agencyName, clientName }),
        stores,
        scheduleMap,
        teams,
        membersByTeam: allMembersMap,
      });
      toast.success(t("common.spreadsheetExported"));
    } catch (e: any) {
      toast.error(e?.message || "Erro ao exportar planilha");
    }
  };

  const handleExportTeam = async (team: InstallationTeam, members: TeamMember[], vehicles: TeamVehicle[]) => {
    if (!team) return;
    try {
      await exportTeamDetail({
        team,
        members,
        vehicles,
        campaignName,
        clientName,
        agencyName,
        fileName: buildExportFileName(`Equipe_${team.name}`, { agencyName, clientName }),
      });
      toast.success(t("common.spreadsheetExported"));
    } catch (e: any) {
      toast.error(e?.message || "Erro ao exportar planilha");
    }
  };

  // Count active filters (all filters live inside the Filtros popover, except search)
  const secondaryFilterCount = [filterState, filterApproval, filterResponsibility, filterDate, filterCity, filterPeriod, filterTeam, filterPreference, filterLocked, filterReschedule, filterModel].filter(Boolean).length;

  // Approval badge helper
  const approvalBadgeClass = (status: ApprovalStatusValue) => {
    if (status === "approved") return "badge-success";
    if (status === "rejected") return "badge-danger";
    return "badge-warning";
  };
  const approvalBadgeText = (status: ApprovalStatusValue) => {
    if (status === "approved") return `✔ ${t("scheduling.approved")}`;
    if (status === "rejected") return `✗ ${t("scheduling.rejected")}`;
    return `⏳ ${t("scheduling.underReview")}`;
  };

  return (
    <div className="space-y-4">
      {/* Filters — Primary row */}
      <div className="flex gap-2 items-center flex-wrap lg:flex-nowrap">
          <div className="relative w-full sm:w-[200px] sm:shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("stores.searchAll")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-card border-border h-9 text-sm"
            />
          </div>

          {/* All filters */}

          <Popover open={showMoreFilters} onOpenChange={setShowMoreFilters}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5 shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filtros
                {secondaryFilterCount > 0 && (
                  <span className="badge-base badge-info ml-1">{secondaryFilterCount}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4 space-y-3 max-h-[70vh] overflow-y-auto" align="start">
              <p className="text-xs font-semibold text-foreground">Filtros</p>
              <select
                value={filterState}
                onChange={(e) => { setFilterState(e.target.value); setFilterCity(""); }}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground"
              >
                <option value="">{t("filters.allStates")}</option>
                {states.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.allCities")}</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={filterApproval}
                onChange={(e) => setFilterApproval(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground"
              >
                <option value="">{t("filters.approvals")}</option>
                <option value="approved">{t("filters.approved")}</option>
                <option value="pending">{t("filters.pendency")}</option>
                <option value="rejected">{t("filters.rejected")}</option>
                <option value="missing_os">{t("filters.missingOs")}</option>
              </select>
              <select
                value={filterResponsibility}
                onChange={(e) => setFilterResponsibility(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground"
              >
                <option value="">{t("filters.responsible")}</option>
                <option value="team">{t("scheduling.teamLabel")}</option>
                <option value="client">{t("scheduling.client")}</option>
              </select>
              <div className="flex gap-2 items-center">
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="flex-1 px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground"
                  title={t("common.filter")}
                />
                {filterDate && (
                  <Button variant="ghost" size="sm" className="h-7 px-1.5 text-xs text-muted-foreground" onClick={() => setFilterDate("")}>
                    ✕
                  </Button>
                )}
              </div>
              <select value={filterPeriod} onChange={(e) => setFilterPeriod(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.period")}</option>
                <option value="morning">{t("filters.periodMorning")}</option>
                <option value="afternoon">{t("filters.periodAfternoon")}</option>
                <option value="night">{t("filters.periodNight")}</option>
              </select>
              <select value={filterTeam} onChange={(e) => setFilterTeam(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.team")}</option>
                <option value="no_team">{t("filters.noTeam")}</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select value={filterPreference} onChange={(e) => setFilterPreference(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.preference")}</option>
                {PREFERENCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <select value={filterLocked} onChange={(e) => setFilterLocked(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.lock")}</option>
                <option value="locked">{t("filters.locked")}</option>
                <option value="unlocked">{t("filters.unlocked")}</option>
              </select>
              <select value={filterReschedule} onChange={(e) => setFilterReschedule(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                <option value="">{t("filters.reschedule")}</option>
                <option value="yes">{t("filters.withReschedule")}</option>
                <option value="no">{t("filters.withoutReschedule")}</option>
              </select>
              {storeModels.length > 0 && (
                <select value={filterModel} onChange={(e) => setFilterModel(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-card text-foreground">
                  <option value="">{t("common.model")}</option>
                  {storeModels.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              )}
              {secondaryFilterCount > 0 && (
                <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => {
                  setFilterState(""); setFilterApproval(""); setFilterDate("");
                  setFilterCity(""); setFilterPeriod(""); setFilterTeam("");
                  setFilterPreference(""); setFilterResponsibility(""); setFilterLocked(""); setFilterReschedule(""); setFilterModel("");
                }}>
                  Limpar filtros
                </Button>
              )}
            </PopoverContent>
          </Popover>


          {/* View teams + More actions */}
          <div className="ml-auto flex items-center gap-1.5">
            <div className="inline-flex rounded-md border border-border overflow-hidden h-9 shrink-0" role="group" aria-label="Modo de visualização">
              <button
                type="button"
                onClick={() => setViewMode('card')}
                className={cn(
                  "px-2.5 flex items-center gap-1 text-xs transition-colors",
                  viewMode === 'card' ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
                )}
                title="Visualização em cards"
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  "px-2.5 flex items-center gap-1 text-xs transition-colors border-l border-border",
                  viewMode === 'list' ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
                )}
                title="Visualização em listagem"
              >
                <ListIcon className="w-3.5 h-3.5" /> Listagem
              </button>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-xs gap-1 shrink-0"
              onClick={() => setViewTeamsOpen(true)}
            >
              <Users className="w-3.5 h-3.5" /> Consultar Equipes
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 text-xs gap-1 shrink-0">
                  <MoreHorizontal className="w-3.5 h-3.5" /> Mais ações
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[220px]">
                <DropdownMenuItem onClick={() => setTeamDialogOpen(true)}>
                  <Wrench className="w-3.5 h-3.5 mr-2" /> {t("scheduling.teams")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportTeams}>
                  <Users className="w-3.5 h-3.5 mr-2" /> {t("scheduling.exportTeams")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportTeamsByStore}>
                  <Users className="w-3.5 h-3.5 mr-2" /> Exportar Por Loja
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExport}>
                  <Download className="w-3.5 h-3.5 mr-2" /> {t("common.export")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportCronogramaPdf}>
                  <FileText className="w-3.5 h-3.5 mr-2" /> Cronograma (PDF)
                </DropdownMenuItem>
                {canEdit && canImportExecution && (
                  <DropdownMenuItem onClick={() => setImportExecutionOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-2" /> {t("scheduling.importFromOtherCampaign", "Importar de outra campanha")}
                  </DropdownMenuItem>
                )}
                {canLockCards && (

                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-[var(--s-danger)] focus:text-[var(--s-danger)]"
                      disabled={bulkLockLoading}
                      onClick={async () => {
                        setBulkLockLoading(true);
                        try {
                          const unlocked = displayedStores.filter(s => scheduleMap[s.id] && !scheduleMap[s.id]?.locked);
                          const allLocked = unlocked.length === 0;
                          const newLocked = !allLocked;
                          const ids = displayedStores.map(s => scheduleMap[s.id]?.id).filter(Boolean) as string[];
                          if (ids.length === 0) { setBulkLockLoading(false); return; }
                          const { error } = await supabase.from("campaign_schedules").update({ locked: newLocked } as any).in("id", ids);
                          if (error) throw error;
                          queryClient.invalidateQueries({ queryKey: ["campaign_schedules", campaignId] });
                          toast.success(newLocked ? `${ids.length} ${t("common.cardsBlocked")}` : `${ids.length} ${t("common.cardsUnblocked")}`);
                        } catch (err: any) {
                          toast.error(err.message || t("common.errorChangingLockBulk"));
                        } finally {
                          setBulkLockLoading(false);
                        }
                      }}
                    >
                      {(() => {
                        const unlocked = displayedStores.filter(s => scheduleMap[s.id] && !scheduleMap[s.id]?.locked);
                        const allLocked = unlocked.length === 0 && displayedStores.some(s => scheduleMap[s.id]);
                        return allLocked
                          ? <><LockOpen className="w-3.5 h-3.5 mr-2" /> {t("common.unlockAll")}</>
                          : <><Lock className="w-3.5 h-3.5 mr-2" /> {t("common.lockAll")}</>;
                      })()}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
      </div>

      {/* KPI Summary Bar */}
      {(() => {
        const total = filteredStores.length;
        const scheduled = filteredStores.filter(s => {
          const sch = scheduleMap[s.id];
          const effDate = sch?.reschedule_enabled ? sch?.reschedule_date : sch?.scheduled_date;
          return !!effDate;
        }).length;
        const noDate = total - scheduled;
        const approved = filteredStores.filter(s => {
          const sch = scheduleMap[s.id];
          return sch?.store_approval_status === "approved" && sch?.team_approval_status === "approved";
        }).length;
        const withTeam = filteredStores.filter(s => scheduleMap[s.id]?.team_id).length;
        const withReschedule = filteredStores.filter(s => scheduleMap[s.id]?.reschedule_enabled).length;
        const withOccurrence = filteredStores.filter(s => {
          const occ = storeOccurrenceStatus[s.id];
          return occ?.hasOccurrence && !occ.allResolved;
        }).length;
        const noOs = filteredStores.filter(s => !scheduleMap[s.id]?.installation_os?.trim()).length;

        const items = [
          { key: "total" as const, value: total, label: t("common.total"), isTotal: true, dangerWhenPositive: false },
          { key: "scheduled" as const, value: scheduled, label: t("scheduling.scheduled"), isTotal: false, dangerWhenPositive: false },
          { key: "noDate" as const, value: noDate, label: t("scheduling.noDate"), isTotal: false, dangerWhenPositive: false },
          { key: "approved" as const, value: approved, label: t("filters.approved"), isTotal: false, dangerWhenPositive: false },
          { key: "withTeam" as const, value: withTeam, label: t("scheduling.withTeam"), isTotal: false, dangerWhenPositive: false },
          { key: "withReschedule" as const, value: withReschedule, label: t("dashboard.withReschedule"), isTotal: false, dangerWhenPositive: false },
          { key: "withOccurrence" as const, value: withOccurrence, label: t("scheduling.withOccurrence"), isTotal: false, dangerWhenPositive: true },
          { key: "noOs" as const, value: noOs, label: t("scheduling.noOs", "Sem OS"), isTotal: false, dangerWhenPositive: true },
        ];
        return (
          <>
            <div
              className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1 rounded-md"
              style={{
                padding: "8px",
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {items.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSummaryFilter(prev => prev === m.key ? "" : m.key)}
                  className="flex flex-col items-center justify-center text-center gap-0.5 rounded-md py-2 px-1 min-w-0 transition-colors hover:bg-[var(--bg-muted)]"
                  style={{
                    cursor: "pointer",
                    ...(summaryFilter === m.key ? { backgroundColor: "var(--bg-muted)" } : {}),
                  }}
                >
                  <span
                    className="font-bold leading-none"
                    style={{
                      fontSize: m.isTotal ? 22 : 18,
                      color: m.dangerWhenPositive && m.value > 0 ? "var(--s-danger)" : "var(--text-primary)",
                    }}
                  >
                    {m.value}
                  </span>
                  <span
                    className="leading-tight truncate max-w-full"
                    style={{ fontSize: 10, color: "var(--text-secondary)", fontWeight: 500 }}
                    title={m.label}
                  >
                    {m.label}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setViewTeamsOpen(true)}
                className="flex flex-col items-center justify-center text-center gap-0.5 rounded-md py-2 px-1 min-w-0 transition-colors hover:bg-[var(--bg-muted)]"
                style={{ cursor: "pointer" }}
              >
                <span
                  className="font-bold leading-none"
                  style={{ fontSize: 18, color: "var(--text-primary)" }}
                >
                  {teams.length}
                </span>
                <span
                  className="leading-tight truncate max-w-full"
                  style={{ fontSize: 10, color: "var(--text-secondary)", fontWeight: 500 }}
                  title={t("scheduling.teams", "Equipes")}
                >
                  {t("scheduling.teams", "Equipes")}
                </span>
              </button>
            </div>

            {summaryFilter && summaryFilter !== "total" && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{t("filters.filteringBy")} <strong className="text-foreground">{
                  { scheduled: t("scheduling.scheduled"), noDate: t("scheduling.noDate"), approved: t("filters.approved"), withTeam: t("scheduling.withTeam"), withReschedule: t("dashboard.withReschedule"), withOccurrence: t("scheduling.withOccurrence"), noOs: t("scheduling.noOs", "Sem OS") }[summaryFilter]
                }</strong> ({displayedStores.length})</span>
                <Button variant="ghost" size="sm" className="h-5 px-1.5 text-xs" onClick={() => setSummaryFilter("")}>✕</Button>
              </div>
            )}
          </>
        );
      })()}

      {/* Store Cards */}
      {viewMode === 'card' && (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {displayedStores.map((store) => {
          const schedule = scheduleMap[store.id];
          const selectedDate = schedule?.scheduled_date ? new Date(schedule.scheduled_date + "T12:00:00") : undefined;
          const storeContacts = contactsByStore[store.id] || [];
          const assignedTeam = schedule?.team_id ? teamMap[schedule.team_id] : null;
          const teamMembers: TeamMember[] = schedule?.team_id ? (allMembersMap[schedule.team_id] || []) : [];
          const teamVehicles: TeamVehicle[] = schedule?.team_id ? (allVehiclesMap[schedule.team_id] || []) : [];
          const teamIncomplete = assignedTeam ? isTeamIncomplete(teamMembers) : false;

          const isReschedule = !!schedule?.reschedule_enabled;
          const effectiveStoreStatus = isReschedule
            ? ((schedule?.reschedule_store_approval_status ?? "under_review") as ApprovalStatusValue)
            : ((schedule?.store_approval_status ?? "under_review") as ApprovalStatusValue);
          const effectiveTeamStatus = isReschedule
            ? ((schedule?.reschedule_team_approval_status ?? "under_review") as ApprovalStatusValue)
            : ((schedule?.team_approval_status ?? "under_review") as ApprovalStatusValue);
          const effectiveOs = isReschedule ? schedule?.reschedule_os : schedule?.installation_os;
          const effectiveDate = isReschedule ? schedule?.reschedule_date : schedule?.scheduled_date;
          const effectiveTime = isReschedule ? schedule?.reschedule_time : schedule?.scheduled_time;
          const effectivePref = isReschedule
            ? (schedule?.reschedule_preference || schedule?.installation_preference || "not_informed")
            : (schedule?.installation_preference || "not_informed");

          const storeApproved = effectiveStoreStatus === "approved";
          const teamApproved = effectiveTeamStatus === "approved";
          const hasOs = !!(effectiveOs?.trim());
          const fullyApproved = storeApproved && teamApproved && hasOs;
          const isCardLocked = !!schedule?.locked;
          const cardCanEdit = canEdit && (!isCardLocked || isAdminOrMaster);
          const isExpanded = expandedCards.has(store.id);

          const occStatus = storeOccurrenceStatus[store.id];
          const hasOpenOccurrence = occStatus?.hasOccurrence && !occStatus.allResolved;

          // Border color: green=fully approved, red=rejected, yellow=pending, gray=no date
          const borderLeftColor = fullyApproved
            ? "var(--s-success)"
            : (effectiveStoreStatus === "rejected" || effectiveTeamStatus === "rejected")
              ? "var(--s-danger)"
              : effectiveDate
                ? "var(--s-warning)"
                : "var(--s-neutral)";

          const handleToggleLock = async () => {
            if (!schedule) return;
            setLockLoading(prev => ({ ...prev, [store.id]: true }));
            try {
              const newLocked = !isCardLocked;
              const { error } = await supabase.from("campaign_schedules").update({ locked: newLocked } as any).eq("id", schedule.id);
              if (error) throw error;
              const { data: { user: currentUser } } = await supabase.auth.getUser();
              if (currentUser) {
                await supabase.from("activity_logs").insert({
                  campaign_id: campaignId,
                  store_id: store.id,
                  user_id: currentUser.id,
                  module: "schedules",
                  action: newLocked ? t("common.cardBlocked") : t("common.cardUnblocked"),
                  details: newLocked ? t("common.cardBlocked") : t("common.cardUnblocked"),
                });
              }
              queryClient.invalidateQueries({ queryKey: ["campaign_schedules", campaignId] });
              toast.success(newLocked ? t("common.cardBlocked") : t("common.cardUnblocked"));
            } catch (err: any) {
              toast.error(err.message || t("common.errorChangingLock"));
            } finally {
              setLockLoading(prev => ({ ...prev, [store.id]: false }));
            }
          };

          return (
            <div
              key={store.id}
              className={cn(
                "card-base overflow-hidden flex flex-col transition-shadow duration-150 hover:shadow-md",
                isCardLocked && "opacity-80"
              )}
              style={{ borderLeft: `4px solid ${borderLeftColor}`, padding: 0 }}
            >
              {/* COLLAPSED STATE — always visible */}
              <div
                className="px-4 py-3 cursor-pointer select-none"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("button, a, label, input, select")) return;
                  toggleCardExpanded(store.id);
                }}
              >
                {/* Row 1: Store name + badges */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-[var(--text-primary)] truncate" translate="no">
                      {store.name}
                      {store.nickname && <span className="text-[var(--text-muted)] font-normal ml-1"> — {store.nickname}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {hasOpenOccurrence && (() => {
                      const currentPath = window.location.pathname;
                      const occUrl = `${currentPath}?section=occurrences&filterStore=${encodeURIComponent(store.name)}`;
                      return (
                        <a href={occUrl} target="_blank" rel="noopener noreferrer" className="badge-base badge-danger no-underline hover:opacity-80" onClick={(e) => e.stopPropagation()}>
                          <AlertTriangle className="w-3 h-3" />
                          {t("occurrences.title")} ({occStatus!.count})
                        </a>
                      );
                    })()}
                    {isReschedule && <span className="badge-base badge-warning">{t("scheduling.reschedule").slice(0, 3).toUpperCase()}</span>}
                    {isCardLocked && <span className="badge-base badge-neutral"><Lock className="w-3 h-3" /> {t("common.locked").slice(0, 4).toUpperCase()}</span>}
                    {(reinstallsByStore[store.id] || []).map((r: any) => (
                      <span
                        key={r.id}
                        className="badge-base inline-flex items-center gap-1 border border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30"
                        title={r.reinstall_reason || ""}
                      >
                        <RefreshCw className="w-3 h-3" />
                        {t("occurrences.needsReinstallation")} #{r.reinstall_seq}
                        {r.reinstall_reason ? ` — ${String(r.reinstall_reason).slice(0, 40)}${String(r.reinstall_reason).length > 40 ? "…" : ""}` : ""}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Row 2: Code + State + City */}
                <p className="text-xs text-[var(--text-muted)] mt-0.5" translate="no">
                  {store.store_code && <span className="font-mono font-semibold text-[var(--text-secondary)]">{store.store_code}</span>}
                  {store.store_code && " · "}
                  {store.state || "—"} · {store.city || "—"}
                </p>

                {/* Row 3: Team + Date + Time + Preference */}
                <div className="flex items-center gap-2 mt-1.5 text-xs text-[var(--text-secondary)] flex-wrap">
                  {assignedTeam && (
                    <span className="flex items-center gap-1" translate="no">
                      <Wrench className="w-3 h-3 text-[var(--text-muted)]" />
                      <span className="font-medium">{assignedTeam.name}</span>
                    </span>
                  )}
                  {effectiveDate && (
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3 text-[var(--text-muted)]" />
                      {format(new Date(effectiveDate + "T12:00:00"), "dd/MM/yyyy")}
                    </span>
                  )}
                  {effectiveTime && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                      {effectiveTime}
                    </span>
                  )}
                </div>

                {/* Row 3b: Lojista preferred period — always visible, even without team/date */}
                <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-md border border-primary bg-primary/10 px-2 py-1 text-xs">
                  <Sun className="w-3.5 h-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="font-bold uppercase text-primary">Lojista prefere:</span>
                  <span className={cn("font-semibold truncate", effectivePref === "not_informed" && !inheritanceData?.preferencesMap?.[store.id] ? "text-muted-foreground" : "text-foreground")}>
                    {getPrefLabel(store.id, effectivePref)}
                  </span>
                </div>

                {/* Row 4: Approval badges + chevron */}
                <div className="flex items-center justify-between mt-2 gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">{t("scheduling.storeowner")}</span>
                      <span className={cn("badge-base", approvalBadgeClass(effectiveStoreStatus))}>{approvalBadgeText(effectiveStoreStatus)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">{t("scheduling.teamLabel")}</span>
                      <span className={cn("badge-base", approvalBadgeClass(effectiveTeamStatus))}>{approvalBadgeText(effectiveTeamStatus)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="w-7 h-7 rounded-md bg-[var(--bg-page)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors flex-shrink-0"
                    onClick={(e) => { e.stopPropagation(); toggleCardExpanded(store.id); }}
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* EXPANDED STATE */}
              <div
                className="overflow-hidden transition-all duration-250 ease-in-out"
                style={{ maxHeight: isExpanded ? "4000px" : "0px", opacity: isExpanded ? 1 : 0 }}
              >
                <div className="border-t border-[var(--border-subtle)] px-4 py-3 space-y-3 bg-card">
                  {/* Contact info */}
                  <StoreContactsDisplay
                    store={store}
                    contacts={storeContacts}
                    roleMap={roleMap}
                    schedule={schedule}
                    agencyName={agencyName}
                    clientName={clientName}
                    campaignName={campaignName}
                    messageTemplate={schedulingMsgTemplate}
                  />

                  <hr className="border-[var(--border-subtle)]" />

                  {/* Team assignment */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-foreground flex items-center gap-1">
                      <Wrench className="w-3 h-3" /> {t("scheduling.installationTeam")}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        disabled={!cardCanEdit}
                        value={schedule?.team_id || ""}
                        onChange={(e) => handleFieldChange(store.id, "team_id", e.target.value || null)}
                        className="flex-1 h-8 text-xs rounded-md border border-border bg-card text-foreground px-2"
                      >
                        <option value="">{t("scheduling.noTeam")}</option>
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      {assignedTeam && (
                        <>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className={cn("h-7 text-xs gap-1 px-2", teamIncomplete && "text-amber-500")}>
                              {teamIncomplete && <AlertTriangle className="w-3 h-3" />}
                              <Users className="w-3 h-3" /> Ver
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 max-h-64 overflow-y-auto p-3" align="start">
                            <TeamCardContent team={assignedTeam} members={teamMembers} vehicles={teamVehicles} />
                          </PopoverContent>
                        </Popover>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs gap-1 px-2"
                          title="Exportar esta equipe para Excel"
                          onClick={() => handleExportTeam(assignedTeam, teamMembers, teamVehicles)}
                        >
                          <FileSpreadsheet className="w-3 h-3" /> Excel
                        </Button>
                        <CopyTeamButton
                          className="h-7 text-xs gap-1 px-2"
                          team={assignedTeam}
                          members={teamMembers}
                          vehicles={teamVehicles}
                          campaignName={campaignName}
                          clientName={clientName}
                          agencyName={agencyName}
                        />
                        </>
                      )}
                    </div>
                    {assignedTeam && teamIncomplete && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-medium">{t("scheduling.teamIncomplete")}</span>
                      </div>
                    )}
                  </div>

                  {/* Scheduling fields */}
                  {isReschedule ? (
                    <>
                      {/* Collapsible original data */}
                      <div className="rounded-md border border-muted bg-muted/20">
                        <button
                          type="button"
                          className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wide hover:bg-muted/40 transition-colors"
                          onClick={() => setExpandedOriginal(prev => ({ ...prev, [store.id]: !prev[store.id] }))}
                        >
                          <span>{t("scheduling.originalData")}</span>
                          {expandedOriginal[store.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        {expandedOriginal[store.id] && (
                          <div className="px-3 pb-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
                            <div><span className="font-medium text-foreground">Data:</span> {schedule?.scheduled_date ? format(new Date(schedule.scheduled_date + "T12:00:00"), "dd/MM/yyyy") : "—"}</div>
                            <div><span className="font-medium text-foreground">Horário:</span> {schedule?.scheduled_time || "—"}</div>
                            <div className="flex items-center gap-1"><span className="font-medium text-foreground">OS:</span> {schedule?.installation_os || "—"}{schedule?.installation_os && <CopyOsButton value={schedule.installation_os} className="h-6 w-6" />}</div>
                            <div><span className="font-medium text-foreground">Preferência:</span> {prefLabel(schedule?.installation_preference || "not_informed")}</div>
                          </div>
                        )}
                      </div>

                      {/* Reschedule fields as primary */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-foreground flex items-center gap-1"><CalendarIcon className="w-3 h-3" /> {t("common.date")}</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" size="sm" disabled={!cardCanEdit} className={cn("w-full justify-start text-left text-xs font-normal h-8 overflow-hidden", !schedule?.reschedule_date && "text-muted-foreground")}>
                                <span className="truncate">{schedule?.reschedule_date ? fmt.dateShort(new Date(schedule.reschedule_date + "T12:00:00")) : "Selecionar"}</span>
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={schedule?.reschedule_date ? new Date(schedule.reschedule_date + "T12:00:00") : undefined} onSelect={(date) => handleFieldChange(store.id, "reschedule_date", date ? format(date, "yyyy-MM-dd") : null)} className="p-3 pointer-events-auto" />
                              {schedule?.reschedule_date && (
                                <div className="px-3 pb-3">
                                  <Button variant="ghost" size="sm" className="w-full text-xs text-destructive hover:text-destructive" onClick={() => handleFieldChange(store.id, "reschedule_date", null)}>Limpar data</Button>
                                </div>
                              )}
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {t("common.time")}</label>
                          <div className="flex items-center gap-1">
                            <DebouncedInput type="time" disabled={!cardCanEdit} value={schedule?.reschedule_time || ""} onValueCommit={(val) => handleFieldChange(store.id, "reschedule_time", val || null)} className="h-8 text-xs flex-1" />
                            {schedule?.reschedule_time && cardCanEdit && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive shrink-0" onClick={() => handleFieldChange(store.id, "reschedule_time", null)} title={t("common.remove")}>✕</Button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-foreground flex items-center gap-1"><FileText className="w-3 h-3" /> {t("scheduling.installationOs")}</label>
                          <div className="flex items-center gap-1">
                            <DebouncedInput disabled={!cardCanEdit} placeholder={t("scheduling.osNumber")} value={schedule?.reschedule_os || ""} onValueCommit={(val) => handleFieldChange(store.id, "reschedule_os", val || null)} className="h-8 text-xs flex-1" />
                            <CopyOsButton value={schedule?.reschedule_os} />
                          </div>
                        </div>
                        <div className="space-y-2 rounded-md border border-primary bg-primary/10 p-3 sm:col-span-2">
                          <label className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase"><Sun className="w-4 h-4" /> O CLIENTE PREFERE A INSTALAÇÃO NO PERÍODO DA:</label>
                          <select
                            disabled={!cardCanEdit || !canEditPreference}
                            value={schedule?.reschedule_preference || schedule?.installation_preference || "not_informed"}
                            onChange={(e) => handleFieldChange(store.id, "reschedule_preference", e.target.value)}
                            className="w-full h-9 text-sm font-semibold rounded-md border border-primary bg-card text-foreground px-2 disabled:cursor-not-allowed disabled:opacity-70"
                          >
                            {PREFERENCE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                                {opt.value !== "not_informed" && inheritanceData?.preferencesMap?.[store.id] === opt.value && !schedule?.reschedule_preference && ` (${t("scheduling.inherited", "Sugerido")})`}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground flex items-center gap-1"><CalendarIcon className="w-3 h-3" /> {t("common.date")}</label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" disabled={!cardCanEdit} className={cn("w-full justify-start text-left text-xs font-normal h-8 overflow-hidden", !schedule?.scheduled_date && "text-muted-foreground")}>
                              <span className="truncate">{selectedDate ? fmt.dateShort(selectedDate) : "Selecionar"}</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={selectedDate} onSelect={(date) => handleFieldChange(store.id, "scheduled_date", date ? format(date, "yyyy-MM-dd") : null)} className="p-3 pointer-events-auto" />
                            {selectedDate && (
                              <div className="px-3 pb-3">
                                <Button variant="ghost" size="sm" className="w-full text-xs text-destructive hover:text-destructive" onClick={() => handleFieldChange(store.id, "scheduled_date", null)}>Limpar data</Button>
                              </div>
                            )}
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {t("common.time")}</label>
                        <div className="flex items-center gap-1">
                          <DebouncedInput type="time" disabled={!cardCanEdit} value={schedule?.scheduled_time || ""} onValueCommit={(val) => handleFieldChange(store.id, "scheduled_time", val || null)} className="h-8 text-xs flex-1" />
                          {schedule?.scheduled_time && cardCanEdit && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive shrink-0" onClick={() => handleFieldChange(store.id, "scheduled_time", null)} title={t("common.remove")}>✕</Button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {t("scheduling.installationOs")}
                          {!hasOs && schedule?.scheduled_date && schedule?.scheduled_time && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                        </label>
                        <DebouncedInput disabled={!cardCanEdit} placeholder={t("scheduling.osNumber")} value={schedule?.installation_os || ""} onValueCommit={(val) => handleFieldChange(store.id, "installation_os", val || null)} className="h-9 text-sm w-full" />
                        <div className="flex items-center justify-end gap-1">
                          <CopyOsButton value={schedule?.installation_os} />
                          <OsFileUpload
                            campaignId={campaignId}
                            storeId={store.id}
                            filePath={schedule?.installation_os_file_url || null}
                            disabled={!cardCanEdit}
                            onChange={(path) => handleFieldChange(store.id, "installation_os_file_url", path)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2 rounded-md border border-primary bg-primary/10 p-3 sm:col-span-2">
                        <label className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase"><Sun className="w-4 h-4" /> O CLIENTE PREFERE A INSTALAÇÃO NO PERÍODO DA:</label>
                        <select disabled={!cardCanEdit || !canEditPreference} value={schedule?.installation_preference || "not_informed"} onChange={(e) => handleFieldChange(store.id, "installation_preference", e.target.value)} className="w-full h-9 text-sm font-semibold rounded-md border border-primary bg-card text-foreground px-2 disabled:cursor-not-allowed disabled:opacity-70">
                          {PREFERENCE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                              {opt.value !== "not_informed" && inheritanceData?.preferencesMap?.[store.id] === opt.value && (!schedule?.installation_preference || schedule?.installation_preference === "not_informed") && ` (${t("scheduling.inherited", "Sugerido")})`}
                            </option>
                          ))}
                        </select>
                        {(!schedule?.installation_preference || schedule?.installation_preference === "not_informed") && inheritanceData?.preferencesMap?.[store.id] && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 italic">
                            {t("scheduling.inheritedHint", "Sugerido com base na campanha anterior")}: {
                              PREFERENCE_OPTIONS.find(o => o.value === inheritanceData.preferencesMap[store.id])?.label
                            }
                          </p>
                        )}
                        {(!schedule?.installation_preference || schedule?.installation_preference === "not_informed") && (
                          <p className="text-[10px] text-muted-foreground italic">{t("scheduling.inheritedHint")}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <hr className="border-[var(--border-subtle)]" />

                  {/* Approval Toggles */}
                  {isReschedule ? (
                    <RescheduleApprovalToggles
                      schedule={schedule}
                      storeId={store.id}
                      campaignId={campaignId}
                      canEdit={cardCanEdit}
                      hasDateAndTime={!!(schedule?.reschedule_date && schedule?.reschedule_time)}
                      onMultiUpdate={(fields) => handleMultiFieldChange(store.id, fields)}
                    />
                  ) : (
                    <ApprovalToggles
                      schedule={schedule}
                      storeId={store.id}
                      campaignId={campaignId}
                      canEdit={cardCanEdit}
                      hasDateAndTime={!!(schedule?.scheduled_date && schedule?.scheduled_time)}
                      onMultiUpdate={(fields) => handleMultiFieldChange(store.id, fields)}
                    />
                  )}

                  {/* Reschedule Section */}
                  <RescheduleSection
                    schedule={schedule}
                    storeId={store.id}
                    campaignId={campaignId}
                    canEdit={cardCanEdit}
                    teams={teams}
                    teamMap={teamMap}
                    onFieldChange={(field, value) => handleFieldChange(store.id, field, value)}
                    onMultiUpdate={(fields) => handleMultiFieldChange(store.id, fields)}
                  />

                  {/* Action buttons: Chat, History, Lock, Log */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs gap-1.5 min-h-[44px]"
                      onClick={() => {
                        setHistoryStoreId(store.id);
                        setHistoryStoreName(store.name);
                        setHistoryOpen(true);
                      }}
                    >
                      <History className="w-4 h-4" /> {t("common.details")}
                    </Button>
                    {canLockCards && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn("text-xs gap-1.5 min-h-[44px]", isCardLocked ? "text-destructive" : "")}
                        onClick={handleToggleLock}
                        disabled={!!lockLoading[store.id]}
                      >
                        {isCardLocked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
                        {isCardLocked ? t("common.blocked") : t("common.released")}
                      </Button>
                    )}
                    {isAdminOrMaster && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs gap-1.5 min-h-[44px]"
                        onClick={() => {
                          setLogStoreId(store.id);
                          setLogStoreName(store.name);
                          setLogOpen(true);
                        }}
                      >
                        <ClipboardList className="w-4 h-4" /> Log
                      </Button>
                    )}
                  </div>

                  {/* Close button */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      className="w-7 h-7 rounded-md bg-[var(--bg-page)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      onClick={() => toggleCardExpanded(store.id)}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {viewMode === 'list' && (() => {
        const sorted = [...displayedStores].sort((a, b) => {
          const dir = listSort.dir === 'asc' ? 1 : -1;
          const sa = scheduleMap[a.id];
          const sb = scheduleMap[b.id];
          const aResched = !!sa?.reschedule_enabled;
          const bResched = !!sb?.reschedule_enabled;
          const aDate = (aResched ? sa?.reschedule_date : sa?.scheduled_date) || '';
          const bDate = (bResched ? sb?.reschedule_date : sb?.scheduled_date) || '';
          const aTime = (aResched ? sa?.reschedule_time : sa?.scheduled_time) || '';
          const bTime = (bResched ? sb?.reschedule_time : sb?.scheduled_time) || '';
          let av = '', bv = '';
          if (listSort.key === 'name') { av = (a.nickname || a.name || '').toLowerCase(); bv = (b.nickname || b.name || '').toLowerCase(); }
          else if (listSort.key === 'state') { av = (a.state || '').toLowerCase(); bv = (b.state || '').toLowerCase(); }
          else if (listSort.key === 'city') { av = (a.city || '').toLowerCase(); bv = (b.city || '').toLowerCase(); }
          else if (listSort.key === 'date') { av = `${aDate} ${aTime}`; bv = `${bDate} ${bTime}`; }
          else if (listSort.key === 'team') { 
            av = (sa?.team_id ? teamMap[sa.team_id]?.name : '').toLowerCase(); 
            bv = (sb?.team_id ? teamMap[sb.team_id]?.name : '').toLowerCase(); 
          }
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
          return 0;
        });
        const toggleSort = (key: typeof listSort.key) => {
          setListSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
        };
        const SortHeader = ({ k, label, className }: { k: typeof listSort.key; label: string; className?: string }) => (
          <button
            type="button"
            onClick={() => toggleSort(k)}
            className={cn("flex items-center gap-1 text-left font-medium text-xs uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors", className)}
          >
            {label}
            {listSort.key === k ? (listSort.dir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <span className="w-3 h-3 inline-block opacity-30">↕</span>}
          </button>
        );
        return (
          <div className="card-base overflow-hidden p-0">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b border-border">
                  <tr>
                    <th className="px-3 py-2 text-left"><SortHeader k="name" label="Loja" /></th>
                    <th className="px-3 py-2 text-left"><SortHeader k="state" label="Estado" /></th>
                    <th className="px-3 py-2 text-left"><SortHeader k="city" label="Cidade" /></th>
                    <th className="px-3 py-2 text-left"><SortHeader k="team" label="Equipe" /></th>
                    <th className="px-3 py-2 text-left"><SortHeader k="date" label="Data / Horário" /></th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((store) => {
                    const sc = scheduleMap[store.id];
                    const isResched = !!sc?.reschedule_enabled;
                    const dateStr = isResched ? sc?.reschedule_date : sc?.scheduled_date;
                    const timeStr = isResched ? sc?.reschedule_time : sc?.scheduled_time;
                    const dateFmt = dateStr ? format(new Date(dateStr + "T12:00:00"), "dd/MM/yyyy") : "—";
                    return (
                      <tr
                        key={store.id}
                        className="border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => setExpandedCards((prev) => { const n = new Set(prev); n.add(store.id); return n; })}
                      >
                        <td className="px-3 py-2" translate="no">
                          <div className="font-medium text-foreground">{store.name}</div>
                          {store.nickname && <div className="text-[11px] text-muted-foreground">{store.nickname}</div>}
                        </td>
                        <td className="px-3 py-2" translate="no">{store.state || "—"}</td>
                        <td className="px-3 py-2" translate="no">{store.city || "—"}</td>
                        <td className="px-3 py-2" translate="no">
                          {sc?.team_id ? (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Users className="w-3 h-3 shrink-0" />
                              <span className="break-words">{teamMap[sc.team_id]?.name || "Equipe Removida"}</span>
                            </div>
                          ) : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <CalendarIcon className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>{dateFmt}</span>
                            {timeStr && <><Clock className="w-3.5 h-3.5 text-muted-foreground ml-1" /><span>{timeStr}</span></>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Mobile list */}
            <div className="md:hidden divide-y divide-border">
              {sorted.map((store) => {
                const sc = scheduleMap[store.id];
                const isResched = !!sc?.reschedule_enabled;
                const dateStr = isResched ? sc?.reschedule_date : sc?.scheduled_date;
                const timeStr = isResched ? sc?.reschedule_time : sc?.scheduled_time;
                const dateFmt = dateStr ? format(new Date(dateStr + "T12:00:00"), "dd/MM/yyyy") : "—";
                return (
                  <div
                    key={store.id}
                    className="px-3 py-2 hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => setExpandedCards((prev) => { const n = new Set(prev); n.add(store.id); return n; })}
                  >
                    <div className="font-medium text-foreground" translate="no">{store.name}</div>
                    {store.nickname && <div className="text-[11px] text-muted-foreground" translate="no">{store.nickname}</div>}
                    <div className="text-xs text-muted-foreground mt-0.5" translate="no">
                      {(store.state || "—")} · {(store.city || "—")}
                      {sc?.team_id && ` · ${teamMap[sc.team_id]?.name || "Equipe Removida"}`}
                    </div>
                    <div className="text-xs text-foreground mt-1 flex items-center gap-1.5">
                      <CalendarIcon className="w-3 h-3 text-muted-foreground" />{dateFmt}
                      {timeStr && <><Clock className="w-3 h-3 text-muted-foreground ml-1" />{timeStr}</>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}


      {displayedStores.length === 0 && (
        <EmptyState
          icon={CalendarIcon}
          hasActiveFilters={!!(searchTerm || filterState || filterCity || filterApproval || filterDate || filterPeriod || filterTeam || filterPreference || filterResponsibility || filterLocked || filterReschedule || filterModel || summaryFilter)}
          onClearFilters={() => {
            setSearchTerm(""); setFilterState(""); setFilterCity(""); setFilterApproval(""); setFilterDate("");
            setFilterPeriod(""); setFilterTeam(""); setFilterPreference(""); setFilterResponsibility("");
            setFilterLocked(""); setFilterReschedule(""); setFilterModel(""); setSummaryFilter("");
          }}
        />
      )}

      {/* Team Management Dialog */}
      {importExecutionOpen && <ImportExecutionDialog campaignId={campaignId} clientId={clientId} onClose={() => setImportExecutionOpen(false)} />}
      <InstallationTeamDialog
        open={teamDialogOpen}
        onOpenChange={(o) => {
          setTeamDialogOpen(o);
          if (!o) setTeamDialogInitialId(null);
        }}
        campaignId={campaignId}
        clientId={clientId}
        canEdit={canEdit}
        initialTeamId={teamDialogInitialId}
        stores={stores}
      />

      {/* Read-only Teams Consultation Dialog */}
      <ViewTeamsDialog
        open={viewTeamsOpen}
        onOpenChange={setViewTeamsOpen}
        campaignId={campaignId}
        clientId={clientId}
        canEdit={canEdit}
        onEditTeam={(teamId) => {
          setViewTeamsOpen(false);
          setTeamDialogInitialId(teamId);
          // small delay so the close animation doesn't clash with open
          setTimeout(() => setTeamDialogOpen(true), 120);
        }}
      />




      {/* Per-card History */}
      <ScheduleHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        campaignId={campaignId}
        storeId={historyStoreId}
        storeName={historyStoreName}
      />

      {/* Per-card Activity Log (admin/master only) */}
      {isAdminOrMaster && (
        <ActivityLogPanel
          open={logOpen}
          onOpenChange={setLogOpen}
          campaignId={campaignId}
          storeId={logStoreId}
          storeName={logStoreName}
          module="scheduling"
        />
      )}
    </div>
  );
};

// ─── Sub-component: Approval Toggles ────────────────────

interface ApprovalTogglesProps {
  schedule: Schedule | undefined;
  storeId: string;
  campaignId: string;
  canEdit: boolean;
  hasDateAndTime: boolean;
  onMultiUpdate: (fields: Record<string, any>) => void;
}

function ApprovalToggles({ schedule, storeId, campaignId, canEdit, hasDateAndTime, onMultiUpdate }: ApprovalTogglesProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { user } = useAuth();
  const dbStoreStatus = (schedule?.store_approval_status ?? "under_review") as ApprovalStatusValue;
  const dbTeamStatus = (schedule?.team_approval_status ?? "under_review") as ApprovalStatusValue;

  const [optimisticStoreStatus, setOptimisticStoreStatus] = useState<ApprovalStatusValue | null>(null);
  const [optimisticTeamStatus, setOptimisticTeamStatus] = useState<ApprovalStatusValue | null>(null);

  const storeStatus = optimisticStoreStatus ?? dbStoreStatus;
  const teamStatus = optimisticTeamStatus ?? dbTeamStatus;

  useEffect(() => {
    if (optimisticStoreStatus && dbStoreStatus === optimisticStoreStatus) setOptimisticStoreStatus(null);
  }, [dbStoreStatus, optimisticStoreStatus]);
  useEffect(() => {
    if (optimisticTeamStatus && dbTeamStatus === optimisticTeamStatus) setOptimisticTeamStatus(null);
  }, [dbTeamStatus, optimisticTeamStatus]);

  const hasPendency = storeStatus !== "approved" || teamStatus !== "approved";
  const responsibility = schedule?.responsibility || "team";

  const [localSuggestedDate, setLocalSuggestedDate] = useState(schedule?.suggested_date || "");
  const [localSuggestedTime, setLocalSuggestedTime] = useState(schedule?.suggested_time || "");
  const [localSuggestedDate2, setLocalSuggestedDate2] = useState((schedule as any)?.suggested_date_2 || "");
  const [localSuggestedTime2, setLocalSuggestedTime2] = useState((schedule as any)?.suggested_time_2 || "");

  // Refs track the last value we accepted from props. If the local state has
  // diverged from this baseline, the user is mid-edit and we must NOT overwrite.
  const lastAcceptedSuggestedDate = useRef(schedule?.suggested_date || "");
  const lastAcceptedSuggestedTime = useRef(schedule?.suggested_time || "");
  const lastAcceptedSuggestedDate2 = useRef((schedule as any)?.suggested_date_2 || "");
  const lastAcceptedSuggestedTime2 = useRef((schedule as any)?.suggested_time_2 || "");

  useEffect(() => {
    const propDate = schedule?.suggested_date || "";
    const propTime = schedule?.suggested_time || "";
    const propDate2 = (schedule as any)?.suggested_date_2 || "";
    const propTime2 = (schedule as any)?.suggested_time_2 || "";

    if (localSuggestedDate === lastAcceptedSuggestedDate.current && propDate !== localSuggestedDate) {
      setLocalSuggestedDate(propDate);
      lastAcceptedSuggestedDate.current = propDate;
    } else if (propDate === localSuggestedDate) {
      lastAcceptedSuggestedDate.current = propDate;
    }
    if (localSuggestedTime === lastAcceptedSuggestedTime.current && propTime !== localSuggestedTime) {
      setLocalSuggestedTime(propTime);
      lastAcceptedSuggestedTime.current = propTime;
    } else if (propTime === localSuggestedTime) {
      lastAcceptedSuggestedTime.current = propTime;
    }
    if (localSuggestedDate2 === lastAcceptedSuggestedDate2.current && propDate2 !== localSuggestedDate2) {
      setLocalSuggestedDate2(propDate2);
      lastAcceptedSuggestedDate2.current = propDate2;
    } else if (propDate2 === localSuggestedDate2) {
      lastAcceptedSuggestedDate2.current = propDate2;
    }
    if (localSuggestedTime2 === lastAcceptedSuggestedTime2.current && propTime2 !== localSuggestedTime2) {
      setLocalSuggestedTime2(propTime2);
      lastAcceptedSuggestedTime2.current = propTime2;
    } else if (propTime2 === localSuggestedTime2) {
      lastAcceptedSuggestedTime2.current = propTime2;
    }
  }, [schedule?.suggested_date, schedule?.suggested_time, (schedule as any)?.suggested_date_2, (schedule as any)?.suggested_time_2, localSuggestedDate, localSuggestedTime, localSuggestedDate2, localSuggestedTime2]);

  const handleSetStatus = (field: "store_approval_status" | "team_approval_status", newVal: ApprovalStatusValue) => {
    if (!canEdit) return;
    const now = new Date().toISOString();
    const atField = field === "store_approval_status" ? "store_approved_at" : "team_approved_at";
    const boolField = field === "store_approval_status" ? "store_approved" : "team_approved";
    const otherStatus = field === "store_approval_status"
      ? (schedule?.team_approval_status ?? "under_review")
      : (schedule?.store_approval_status ?? "under_review");

    const updates: Record<string, any> = {
      [field]: newVal,
      [boolField]: newVal === "approved",
      [atField]: now,
    };

    if (newVal === "approved" && otherStatus === "approved") {
      updates.responsibility = null;
      updates.responsibility_at = null;
    }

    if (field === "store_approval_status" && newVal !== "rejected") {
      updates.suggested_date = null;
      updates.suggested_time = null;
    }

    if (field === "team_approval_status" && newVal === "rejected") {
      updates.responsibility = "client";
      updates.responsibility_at = now;
    }

    onMultiUpdate(updates);
  };

  const handleSetResponsibility = (value: string) => {
    if (!canEdit) return;
    onMultiUpdate({
      responsibility: value,
      responsibility_at: new Date().toISOString(),
    });
  };

  const handleSaveSuggested = (field: "suggested_date" | "suggested_time", value: string) => {
    const updates: Record<string, any> = { [field]: value || null };
    if (value) {
      updates.team_approval_status = "pending";
    }
    onMultiUpdate(updates);
  };

  const handleAcceptSuggestion = async (set: 1 | 2) => {
    if (!canEdit) return;
    const oldDate = schedule?.scheduled_date || "";
    const oldTime = schedule?.scheduled_time || "";
    const newDate = set === 1
      ? (localSuggestedDate || schedule?.suggested_date)
      : (localSuggestedDate2 || (schedule as any)?.suggested_date_2);
    const newTime = set === 1
      ? (localSuggestedTime || schedule?.suggested_time)
      : (localSuggestedTime2 || (schedule as any)?.suggested_time_2);
    if (!newDate && !newTime) return;

    const now = new Date().toISOString();

    if (user) {
      let dataPart = "Não definida";
      if (oldDate) {
        try {
          dataPart = format(new Date(oldDate + "T12:00:00"), "dd/MM/yyyy");
        } catch { dataPart = oldDate; }
      }
      const timePart = oldTime || "Não definido";
      const historyMsg = `📋 Sugestão aceita (Opção ${set}). Data anterior: ${dataPart} | Horário anterior: ${timePart}`;
      const { error: histErr } = await supabase.from("schedule_history").insert({
        campaign_id: campaignId,
        store_id: storeId,
        user_id: user.id,
        content: historyMsg,
      });
      if (histErr) console.error("Erro ao salvar histórico:", histErr);
    }

    setOptimisticStoreStatus("approved");
    setOptimisticTeamStatus("approved");
    setLocalSuggestedDate("");
    setLocalSuggestedTime("");
    setLocalSuggestedDate2("");
    setLocalSuggestedTime2("");

    onMultiUpdate({
      ...(newDate ? { scheduled_date: newDate } : {}),
      ...(newTime ? { scheduled_time: newTime } : {}),
      suggested_date: null,
      suggested_time: null,
      suggested_date_2: null,
      suggested_time_2: null,
      store_approval_status: "approved",
      store_approved: true,
      store_approved_at: now,
      team_approval_status: "approved",
      team_approved: true,
      team_approved_at: now,
    });

    toast.success(t("scheduling.suggestionAccepted"));
  };

  const formatTimestamp = (ts: string | null) => {
    if (!ts) return null;
    try {
      return fmt.dateTime(new Date(ts));
    } catch {
      return null;
    }
  };

  const sectionDisabled = !canEdit || !hasDateAndTime;
  const showSuggestion = storeStatus === "rejected";
  const hasSuggestionValues = !!(localSuggestedDate || localSuggestedTime);
  const hasSuggestionValues2 = !!(localSuggestedDate2 || localSuggestedTime2);

  return (
    <div className={cn("space-y-2", !hasDateAndTime && "opacity-50")}>
      <p className="text-[11px] font-semibold text-foreground uppercase tracking-wide mb-1">
        {t("scheduling.approvalStatus")}
        {!hasDateAndTime && <span className="ml-2 text-muted-foreground font-normal normal-case">({t("scheduling.fillDateTime")})</span>}
      </p>
      <ThreeStateToggle
        label={t("scheduling.storeowner")}
        value={storeStatus}
        onChange={(val) => handleSetStatus("store_approval_status", val)}
        timestamp={storeStatus === "approved" ? formatTimestamp(schedule?.store_approved_at ?? null) : null}
        disabled={sectionDisabled}
      />

      {showSuggestion && (
        <div className="ml-[78px] space-y-3 p-3 rounded-lg border border-red-500/30 bg-red-500/5">
          <p className="text-[10px] font-semibold text-destructive uppercase tracking-wide">{t("scheduling.storeownerSuggestions")}</p>
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground">{t("scheduling.option1")}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedDate")}</label>
                <input type="date" disabled={!canEdit} value={localSuggestedDate} onChange={(e) => { setLocalSuggestedDate(e.target.value); handleSaveSuggested("suggested_date", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedTime")}</label>
                <input type="time" disabled={!canEdit} value={localSuggestedTime} onChange={(e) => { setLocalSuggestedTime(e.target.value); handleSaveSuggested("suggested_time", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
            </div>
            {hasSuggestionValues && canEdit && (
              <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 h-7" onClick={() => handleAcceptSuggestion(1)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {t("scheduling.acceptOption", { n: 1 })}
              </Button>
            )}
          </div>
          <div className="border-t border-border" />
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground">{t("scheduling.option2")}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedDate2")}</label>
                <input type="date" disabled={!canEdit} value={localSuggestedDate2} onChange={(e) => { setLocalSuggestedDate2(e.target.value); handleSaveSuggested("suggested_date_2" as any, e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedTime2")}</label>
                <input type="time" disabled={!canEdit} value={localSuggestedTime2} onChange={(e) => { setLocalSuggestedTime2(e.target.value); handleSaveSuggested("suggested_time_2" as any, e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
            </div>
            {hasSuggestionValues2 && canEdit && (
              <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 h-7" onClick={() => handleAcceptSuggestion(2)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {t("scheduling.acceptOption", { n: 2 })}
              </Button>
            )}
          </div>
        </div>
      )}

      <ThreeStateToggle
        label={t("scheduling.teamLabel")}
        value={teamStatus}
        onChange={(val) => handleSetStatus("team_approval_status", val)}
        timestamp={teamStatus === "approved" ? formatTimestamp(schedule?.team_approved_at ?? null) : null}
        disabled={sectionDisabled}
      />

      {hasPendency && (
        <ToggleSwitch
          label={t("scheduling.responsibleLabel")}
          leftLabel={t("scheduling.client")}
          rightLabel={t("scheduling.teamLabel")}
          isLeft={responsibility !== "team"}
          onClickLeft={() => handleSetResponsibility("client")}
          onClickRight={() => handleSetResponsibility("team")}
          timestamp={formatTimestamp(schedule?.responsibility_at ?? null)}
          disabled={sectionDisabled}
        />
      )}
    </div>
  );
}

// ─── Sub-component: Reschedule Section ──────────────────

interface RescheduleSectionProps {
  schedule: Schedule | undefined;
  storeId: string;
  campaignId: string;
  canEdit: boolean;
  teams: InstallationTeam[];
  teamMap: Record<string, InstallationTeam>;
  onFieldChange: (field: string, value: any) => void;
  onMultiUpdate: (fields: Record<string, any>) => void;
}

function RescheduleSection({ schedule, storeId, campaignId, canEdit, teams, teamMap, onFieldChange, onMultiUpdate }: RescheduleSectionProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isEnabled = !!schedule?.reschedule_enabled;

  const handleToggleReschedule = (enabled: boolean) => {
    if (!canEdit) return;
    onMultiUpdate(buildRescheduleToggleUpdates(schedule, enabled));
  };

  return (
    <div className="border-t-2 border-orange-400/50">
      <div className="px-0 py-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-foreground uppercase tracking-wide flex items-center gap-1.5">
          {t("scheduling.rescheduleInstallation")}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => handleToggleReschedule(!isEnabled)}
            className={cn(
              "relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors",
              isEnabled ? "bg-orange-500" : "bg-muted",
              !canEdit && "opacity-50 cursor-not-allowed"
            )}
          >
            <span className={cn("pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition-transform", isEnabled ? "translate-x-5" : "translate-x-0")} />
          </button>
          <span className="text-[10px] font-bold text-muted-foreground">{isEnabled ? t("common.yes") : t("common.no")}</span>
        </div>
      </div>
      {isEnabled && (
        <div className="py-1">
          <p className="text-[10px] text-muted-foreground">
            Os campos de Data, Horário, OS e Aprovação acima já refletem os dados da remarcação.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Sub-component: Reschedule Approval Toggles ─────────

interface RescheduleApprovalTogglesProps {
  schedule: Schedule | undefined;
  storeId: string;
  campaignId: string;
  canEdit: boolean;
  hasDateAndTime: boolean;
  onMultiUpdate: (fields: Record<string, any>) => void;
}

function RescheduleApprovalToggles({ schedule, storeId, campaignId, canEdit, hasDateAndTime, onMultiUpdate }: RescheduleApprovalTogglesProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { user } = useAuth();
  const dbStoreStatus = (schedule?.reschedule_store_approval_status ?? "under_review") as ApprovalStatusValue;
  const dbTeamStatus = (schedule?.reschedule_team_approval_status ?? "under_review") as ApprovalStatusValue;

  const [optimisticStoreStatus, setOptimisticStoreStatus] = useState<ApprovalStatusValue | null>(null);
  const [optimisticTeamStatus, setOptimisticTeamStatus] = useState<ApprovalStatusValue | null>(null);

  const storeStatus = optimisticStoreStatus ?? dbStoreStatus;
  const teamStatus = optimisticTeamStatus ?? dbTeamStatus;

  useEffect(() => {
    if (optimisticStoreStatus && dbStoreStatus === optimisticStoreStatus) setOptimisticStoreStatus(null);
  }, [dbStoreStatus, optimisticStoreStatus]);
  useEffect(() => {
    if (optimisticTeamStatus && dbTeamStatus === optimisticTeamStatus) setOptimisticTeamStatus(null);
  }, [dbTeamStatus, optimisticTeamStatus]);

  const hasPendency = storeStatus !== "approved" || teamStatus !== "approved";
  const responsibility = schedule?.reschedule_responsibility || "team";

  const [localSuggestedDate, setLocalSuggestedDate] = useState(schedule?.reschedule_suggested_date || "");
  const [localSuggestedTime, setLocalSuggestedTime] = useState(schedule?.reschedule_suggested_time || "");
  const [localSuggestedDate2, setLocalSuggestedDate2] = useState(schedule?.reschedule_suggested_date_2 || "");
  const [localSuggestedTime2, setLocalSuggestedTime2] = useState(schedule?.reschedule_suggested_time_2 || "");

  // User-not-editing guard: only sync from props when local matches the
  // last accepted prop value. Prevents refetch echoes from wiping in-flight edits.
  const lastAcceptedSuggestedDate = useRef(schedule?.reschedule_suggested_date || "");
  const lastAcceptedSuggestedTime = useRef(schedule?.reschedule_suggested_time || "");
  const lastAcceptedSuggestedDate2 = useRef(schedule?.reschedule_suggested_date_2 || "");
  const lastAcceptedSuggestedTime2 = useRef(schedule?.reschedule_suggested_time_2 || "");

  useEffect(() => {
    const propDate = schedule?.reschedule_suggested_date || "";
    const propTime = schedule?.reschedule_suggested_time || "";
    const propDate2 = schedule?.reschedule_suggested_date_2 || "";
    const propTime2 = schedule?.reschedule_suggested_time_2 || "";

    if (localSuggestedDate === lastAcceptedSuggestedDate.current && propDate !== localSuggestedDate) {
      setLocalSuggestedDate(propDate);
      lastAcceptedSuggestedDate.current = propDate;
    } else if (propDate === localSuggestedDate) {
      lastAcceptedSuggestedDate.current = propDate;
    }
    if (localSuggestedTime === lastAcceptedSuggestedTime.current && propTime !== localSuggestedTime) {
      setLocalSuggestedTime(propTime);
      lastAcceptedSuggestedTime.current = propTime;
    } else if (propTime === localSuggestedTime) {
      lastAcceptedSuggestedTime.current = propTime;
    }
    if (localSuggestedDate2 === lastAcceptedSuggestedDate2.current && propDate2 !== localSuggestedDate2) {
      setLocalSuggestedDate2(propDate2);
      lastAcceptedSuggestedDate2.current = propDate2;
    } else if (propDate2 === localSuggestedDate2) {
      lastAcceptedSuggestedDate2.current = propDate2;
    }
    if (localSuggestedTime2 === lastAcceptedSuggestedTime2.current && propTime2 !== localSuggestedTime2) {
      setLocalSuggestedTime2(propTime2);
      lastAcceptedSuggestedTime2.current = propTime2;
    } else if (propTime2 === localSuggestedTime2) {
      lastAcceptedSuggestedTime2.current = propTime2;
    }
  }, [schedule?.reschedule_suggested_date, schedule?.reschedule_suggested_time, schedule?.reschedule_suggested_date_2, schedule?.reschedule_suggested_time_2, localSuggestedDate, localSuggestedTime, localSuggestedDate2, localSuggestedTime2]);

  const handleSetStatus = (field: "reschedule_store_approval_status" | "reschedule_team_approval_status", newVal: ApprovalStatusValue) => {
    if (!canEdit) return;
    const now = new Date().toISOString();
    const atField = field === "reschedule_store_approval_status" ? "reschedule_store_approved_at" : "reschedule_team_approved_at";

    const updates: Record<string, any> = {
      [field]: newVal,
      [atField]: now,
    };

    if (newVal === "approved") {
      const otherStatus = field === "reschedule_store_approval_status"
        ? (schedule?.reschedule_team_approval_status ?? "under_review")
        : (schedule?.reschedule_store_approval_status ?? "under_review");
      if (otherStatus === "approved") {
        updates.reschedule_responsibility = null;
        updates.reschedule_responsibility_at = null;
      }
    }

    if (field === "reschedule_store_approval_status" && newVal !== "rejected") {
      updates.reschedule_suggested_date = null;
      updates.reschedule_suggested_time = null;
    }

    if (field === "reschedule_team_approval_status" && newVal === "rejected") {
      updates.reschedule_responsibility = "client";
      updates.reschedule_responsibility_at = now;
    }

    onMultiUpdate(updates);
  };

  const handleSetResponsibility = (value: string) => {
    if (!canEdit) return;
    onMultiUpdate({
      reschedule_responsibility: value,
      reschedule_responsibility_at: new Date().toISOString(),
    });
  };

  const handleSaveSuggested = (field: string, value: string) => {
    const updates: Record<string, any> = { [field]: value || null };
    if (value) {
      updates.reschedule_team_approval_status = "pending";
    }
    onMultiUpdate(updates);
  };

  const handleAcceptSuggestion = async (set: 1 | 2) => {
    if (!canEdit) return;
    const newDate = set === 1 ? localSuggestedDate : localSuggestedDate2;
    const newTime = set === 1 ? localSuggestedTime : localSuggestedTime2;
    if (!newDate && !newTime) return;

    const now = new Date().toISOString();

    setOptimisticStoreStatus("approved");
    setOptimisticTeamStatus("approved");
    setLocalSuggestedDate("");
    setLocalSuggestedTime("");
    setLocalSuggestedDate2("");
    setLocalSuggestedTime2("");

    onMultiUpdate({
      ...(newDate ? { reschedule_date: newDate } : {}),
      ...(newTime ? { reschedule_time: newTime } : {}),
      reschedule_suggested_date: null,
      reschedule_suggested_time: null,
      reschedule_suggested_date_2: null,
      reschedule_suggested_time_2: null,
      reschedule_store_approval_status: "approved",
      reschedule_store_approved_at: now,
      reschedule_team_approval_status: "approved",
      reschedule_team_approved_at: now,
    });

    toast.success(t("scheduling.suggestionAcceptedReschedule"));
  };

  const formatTimestamp = (ts: string | null) => {
    if (!ts) return null;
    try { return fmt.dateTime(new Date(ts)); } catch { return null; }
  };

  const sectionDisabled = !canEdit || !hasDateAndTime;
  const showSuggestion = storeStatus === "rejected";
  const hasSuggestionValues = !!(localSuggestedDate || localSuggestedTime);
  const hasSuggestionValues2 = !!(localSuggestedDate2 || localSuggestedTime2);

  return (
    <div className={cn("border-t border-orange-400/30 pt-2 space-y-2", !hasDateAndTime && "opacity-50")}>
      <p className="text-[11px] font-semibold text-foreground uppercase tracking-wide mb-1">
        {t("scheduling.approvalReschedule")}
        {!hasDateAndTime && <span className="ml-2 text-muted-foreground font-normal normal-case">({t("scheduling.fillDateTime")})</span>}
      </p>
      <ThreeStateToggle
        label={t("scheduling.storeowner")}
        value={storeStatus}
        onChange={(val) => handleSetStatus("reschedule_store_approval_status", val)}
        timestamp={storeStatus === "approved" ? formatTimestamp(schedule?.reschedule_store_approved_at ?? null) : null}
        disabled={sectionDisabled}
      />

      {showSuggestion && (
        <div className="ml-[78px] space-y-3 p-3 rounded-lg border border-red-500/30 bg-red-500/5">
          <p className="text-[10px] font-semibold text-destructive uppercase tracking-wide">{t("scheduling.storeownerSuggestionsReschedule")}</p>
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground">{t("scheduling.option1")}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedDate")}</label>
                <input type="date" disabled={!canEdit} value={localSuggestedDate} onChange={(e) => { setLocalSuggestedDate(e.target.value); handleSaveSuggested("reschedule_suggested_date", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedTime")}</label>
                <input type="time" disabled={!canEdit} value={localSuggestedTime} onChange={(e) => { setLocalSuggestedTime(e.target.value); handleSaveSuggested("reschedule_suggested_time", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
            </div>
            {hasSuggestionValues && canEdit && (
              <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 h-7" onClick={() => handleAcceptSuggestion(1)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {t("scheduling.acceptOption", { n: 1 })}
              </Button>
            )}
          </div>
          <div className="border-t border-border" />
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground">{t("scheduling.option2")}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedDate2")}</label>
                <input type="date" disabled={!canEdit} value={localSuggestedDate2} onChange={(e) => { setLocalSuggestedDate2(e.target.value); handleSaveSuggested("reschedule_suggested_date_2", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-muted-foreground">{t("scheduling.suggestedTime2")}</label>
                <input type="time" disabled={!canEdit} value={localSuggestedTime2} onChange={(e) => { setLocalSuggestedTime2(e.target.value); handleSaveSuggested("reschedule_suggested_time_2", e.target.value); }} className="w-full h-7 text-xs rounded-md border border-border bg-card text-foreground px-2" />
              </div>
            </div>
            {hasSuggestionValues2 && canEdit && (
              <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 h-7" onClick={() => handleAcceptSuggestion(2)}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {t("scheduling.acceptOption", { n: 2 })}
              </Button>
            )}
          </div>
        </div>
      )}

      <ThreeStateToggle
        label={t("scheduling.teamLabel")}
        value={teamStatus}
        onChange={(val) => handleSetStatus("reschedule_team_approval_status", val)}
        timestamp={teamStatus === "approved" ? formatTimestamp(schedule?.reschedule_team_approved_at ?? null) : null}
        disabled={sectionDisabled}
      />

      {hasPendency && (
        <ToggleSwitch
          label={t("scheduling.responsibleLabel")}
          leftLabel={t("scheduling.client")}
          rightLabel={t("scheduling.teamLabel")}
          isLeft={responsibility !== "team"}
          onClickLeft={() => handleSetResponsibility("client")}
          onClickRight={() => handleSetResponsibility("team")}
          timestamp={formatTimestamp(schedule?.reschedule_responsibility_at ?? null)}
          disabled={sectionDisabled}
        />
      )}
    </div>
  );
}

// ─── Sub-component: ThreeStateToggle ────────────────────

interface ThreeStateToggleProps {
  label: string;
  value: ApprovalStatusValue;
  onChange: (val: ApprovalStatusValue) => void;
  timestamp: string | null;
  disabled?: boolean;
}

const STATUS_CONFIG: Record<ApprovalStatusValue, { label: string; bg: string; border: string; activeBg: string }> = {
  approved: { label: "✅", bg: "bg-emerald-500/15", border: "border-emerald-500/40", activeBg: "bg-emerald-500" },
  under_review: { label: "⏳", bg: "bg-amber-500/15", border: "border-amber-500/40", activeBg: "bg-amber-500" },
  rejected: { label: "❌", bg: "bg-red-500/15", border: "border-red-500/40", activeBg: "bg-red-500" },
};

function ThreeStateToggle({ label, value, onChange, timestamp, disabled }: ThreeStateToggleProps) {
  const options: ApprovalStatusValue[] = ["approved", "under_review", "rejected"];
  const safeValue: ApprovalStatusValue = STATUS_CONFIG[value] ? value : "under_review";
  const activeIdx = options.indexOf(safeValue);
  const cfg = STATUS_CONFIG[safeValue];

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-semibold text-muted-foreground w-[70px] shrink-0 uppercase tracking-wide">{label}</span>
      <div
        className={cn(
          "relative flex items-center rounded-full h-8 w-full max-w-[280px] border transition-colors select-none overflow-hidden",
          disabled && "opacity-60 cursor-not-allowed",
          cfg.bg, cfg.border
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300 shadow-sm pointer-events-none",
            cfg.activeBg
          )}
          style={{
            width: `calc(${100 / 3}% - 4px)`,
            left: activeIdx === 0 ? "2px" : activeIdx === 1 ? `calc(${100 / 3}% + 0px)` : `calc(${200 / 3}% - 2px)`,
          }}
        />
        {options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={cn(
              "relative z-10 flex-1 text-center text-[10px] font-bold transition-colors cursor-pointer min-h-[44px]",
              i === activeIdx ? "text-primary-foreground" : "text-foreground"
            )}
          >
            {STATUS_CONFIG[opt].label}
          </button>
        ))}
      </div>
      {timestamp && (
        <span className="text-[9px] text-muted-foreground whitespace-nowrap">{timestamp}</span>
      )}
    </div>
  );
}

// ─── Sub-component: Toggle Switch (binary, used for Responsibility) ──

interface ToggleSwitchProps {
  label: string;
  leftLabel: string;
  rightLabel: string;
  isLeft: boolean;
  onClickLeft: () => void;
  onClickRight: () => void;
  timestamp: string | null;
  disabled?: boolean;
}

function ToggleSwitch({ label, leftLabel, rightLabel, isLeft, onClickLeft, onClickRight, timestamp, disabled }: ToggleSwitchProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-semibold text-muted-foreground w-[70px] shrink-0 uppercase tracking-wide">{label}</span>
      <div
        className={cn(
          "relative flex items-center rounded-full h-8 w-full max-w-[220px] border transition-colors select-none overflow-hidden",
          disabled && "opacity-60 cursor-not-allowed",
          isLeft
            ? "bg-emerald-500/15 border-emerald-500/40"
            : "bg-amber-500/15 border-amber-500/40"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 bottom-0.5 w-1/2 rounded-full transition-all duration-300 shadow-sm pointer-events-none",
            isLeft
              ? "left-0.5 bg-emerald-500"
              : "left-[calc(50%-2px)] bg-amber-500"
          )}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={onClickLeft}
          className={cn(
            "relative z-10 flex-1 text-center text-[10px] font-bold transition-colors cursor-pointer min-h-[44px]",
            isLeft ? "text-primary-foreground" : "text-foreground"
          )}
        >{leftLabel}</button>
        <button
          type="button"
          disabled={disabled}
          onClick={onClickRight}
          className={cn(
            "relative z-10 flex-1 text-center text-[10px] font-bold transition-colors cursor-pointer min-h-[44px]",
            !isLeft ? "text-primary-foreground" : "text-foreground"
          )}
        >{rightLabel}</button>
      </div>
      {timestamp && (
        <span className="text-[9px] text-muted-foreground whitespace-nowrap">{timestamp}</span>
      )}
    </div>
  );
}

// ─── Sub-component: Store Contacts Display ──────────────

interface StoreContactsDisplayProps {
  store: ClientStore;
  contacts: StoreContact[];
  roleMap: Record<string, string>;
  schedule: Schedule | undefined;
  agencyName: string;
  clientName: string;
  campaignName: string;
  messageTemplate?: string;
}

function StoreContactsDisplay({ store, contacts, roleMap, schedule, agencyName, clientName, campaignName, messageTemplate }: StoreContactsDisplayProps) {
  const { t } = useTranslation();
  const storeName = store.nickname || store.name;
  const hasContacts = contacts.length > 0;
  const primaryContact = hasContacts ? contacts[0] : null;

  if (!hasContacts) {
    return (
      <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4">
        <span><span className="font-medium text-foreground">{t("common.contact")}:</span> {store.manager_name || "—"}</span>
        <span><span className="font-medium text-foreground">{t("common.phone")}:</span> {store.phone || "—"}</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <ContactRow
        contact={primaryContact!}
        roleMap={roleMap}
        schedule={schedule}
        agencyName={agencyName}
        clientName={clientName}
        campaignName={campaignName}
        messageTemplate={messageTemplate}
        storeName={storeName}
      />
      {contacts.length > 1 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 text-xs gap-1 px-2 text-muted-foreground hover:text-foreground">
              <Users className="w-3 h-3" />
              {t("scheduling.seeAllContacts", { count: contacts.length })}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 max-h-64 overflow-y-auto p-3" align="start">
            <p className="text-xs font-semibold text-foreground mb-2">{t("scheduling.storeContacts")}</p>
            <div className="space-y-2.5">
              {contacts.map((contact) => (
                <ContactRow
                  key={contact.id}
                  contact={contact}
                  roleMap={roleMap}
                  schedule={schedule}
                  agencyName={agencyName}
                  clientName={clientName}
                  campaignName={campaignName}
                  showRole
                  messageTemplate={messageTemplate}
                  storeName={storeName}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

// ─── Sub-component: Single Contact Row ──────────────────

interface ContactRowProps {
  contact: StoreContact;
  roleMap: Record<string, string>;
  schedule: Schedule | undefined;
  agencyName: string;
  clientName: string;
  campaignName: string;
  showRole?: boolean;
  messageTemplate?: string;
  storeName?: string;
}

function ContactRow({ contact, roleMap, schedule, agencyName, clientName, campaignName, showRole, messageTemplate, storeName }: ContactRowProps) {
  const roleName = contact.role_id ? roleMap[contact.role_id] : null;

  return (
    <div className="text-xs text-muted-foreground space-y-0.5">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="font-medium text-foreground">{contact.name || "—"}</span>
        {showRole && roleName && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{roleName}</span>
        )}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {contact.phone && (
          <span className="flex items-center gap-1">
            <Phone className="w-3 h-3" />
            {contact.phone}
            <a
              href={buildWhatsAppUrl(contact.phone, contact.name, agencyName, clientName, campaignName, schedule?.scheduled_date ?? null, schedule?.scheduled_time ?? null, messageTemplate, storeName)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-primary-foreground transition-colors"
              title="WhatsApp"
            >
              <MessageCircle className="w-3 h-3" />
            </a>
          </span>
        )}
        {contact.email && (
          <span className="flex items-center gap-1">
            <Mail className="w-3 h-3" />
            {contact.email}
          </span>
        )}
      </div>
    </div>
  );
}

export default SchedulingTab;
