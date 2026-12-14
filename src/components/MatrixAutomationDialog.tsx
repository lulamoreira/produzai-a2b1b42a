import React, { useState, useMemo, useCallback, useEffect } from "react";
import { buildAdjustChanges, findAdjustConflicts, isValidAdjustValue, parseAdjustConfig, type AdjustConfig } from "@/lib/matrixAdjustExisting";
import { AdjustExistingPanel } from "@/components/Matrix/AdjustExistingPanel";
import { FIELD_OPERATIONS, opMeta, parseFieldOperation, computeFieldQuantity, type FieldOperation } from "@/lib/matrixFieldOperation";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, ArrowRight, Check, AlertTriangle, Eye, Save, FolderOpen, Play, Layers, Shield, Pencil, Loader2, PlusCircle, X, Copy } from "lucide-react";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import type { ClientStore, CampaignPiece, CampaignKit } from "@/hooks/useMultiClientData";
import { useAutomationTemplates, type AutomationTemplateItem, type AutomationKind } from "@/hooks/useAutomationTemplates";
import { GroupRunReviewDialog, buildValidations, type TemplateValidation } from "@/components/Matrix/GroupRunReviewDialog";
import { GroupRunErrorDialog, type GroupRunResult } from "@/components/Matrix/GroupRunErrorDialog";
import { applyRateioBulk } from "@/lib/applyRateioBulk";
import ImportAutomationsFromCampaignDialog from "@/components/ImportAutomationsFromCampaignDialog";

// Publication marker: location bulk-add shortcut included in the production artifact.
/* ─── Types ──────────────────────────────────────────────── */

type CustomFieldDef = { key: string; label: string; index: number };

type SelectedItem = AutomationTemplateItem;

type OutsideFilterAction = "keep" | "zero";

type PreviewRow = {
  storeId: string;
  storeName: string;
  group: "update" | "outside_with_value" | "ignored";
  pieceId: string;
  pieceName: string;
  currentQty: number;
  newQty: number;
  action: OutsideFilterAction;
};

type FilterOperator = "igual" | "diferente" | "contem" | "nao_contem";
type FilterCondition = "E" | "OU";

interface AutomationFilter {
  id: string;
  campo: string;
  operador: FilterOperator;
  valor: string;
}

interface FilterGroup {
  filtros: AutomationFilter[];
  condicoes: FilterCondition[];
}

/* ─── Props ──────────────────────────────────────────────── */

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaignId: string;
  clientId: string;
  stores: ClientStore[];
  pieces: CampaignPiece[];
  kits: CampaignKit[];
  kitPieces: { kit_id: string; piece_id: string; quantity: number }[];
  qtyMap: Record<string, number>;
  customFieldLabels: CustomFieldDef[];
  onComplete: () => void | Promise<void>;
  isNegotiationView?: boolean;
  negotiationSupplierId?: string | null;
  isAdjustmentView?: boolean;
  adjustmentId?: string | null;
  runBulkWithHistory?: (
    label: string,
    upserts: { campaignId: string; storeId: string; pieceId: string; quantity: number }[],
    deletes: { campaignId: string; storeId: string; pieceId: string }[],
  ) => Promise<void>;
}

/* ─── Helpers ────────────────────────────────────────────── */

function createEmptyFilter(): AutomationFilter {
  return { id: crypto.randomUUID(), campo: "", operador: "igual", valor: "" };
}

function avaliarFiltro(store: ClientStore, filtro: AutomationFilter): boolean {
  const valorLoja = String((store as any)[filtro.campo] ?? "").toLowerCase();
  const valorFiltro = filtro.valor.toLowerCase();
  switch (filtro.operador) {
    case "igual": return valorLoja === valorFiltro;
    case "diferente": return valorLoja !== valorFiltro;
    case "contem": return valorLoja.includes(valorFiltro);
    case "nao_contem": return !valorLoja.includes(valorFiltro);
    default: return false;
  }
}

function filtrarLojas(stores: ClientStore[], grupo: FilterGroup): ClientStore[] {
  const validFilters = grupo.filtros.filter(f => f.campo && f.valor);
  if (validFilters.length === 0) return stores;

  return stores.filter(store => {
    const resultados = validFilters.map(f => avaliarFiltro(store, f));
    let resultado = resultados[0];
    for (let i = 0; i < grupo.condicoes.length && i < resultados.length - 1; i++) {
      const op = grupo.condicoes[i];
      const prox = resultados[i + 1];
      if (op === "E") {
        resultado = resultado && prox;
      } else {
        resultado = resultado || prox;
      }
    }
    return resultado;
  });
}

type Operation = FieldOperation;

/* ─── STORE_LIST: matching de nomes colados ──────────────── */

/** Normaliza um texto de loja: minúsculas, sem acento/pontuação, sem "shopping". */
function normStoreText(raw: string | null | undefined): string {
  return (raw ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\bshopping\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pontuação de similaridade entre a query normalizada e um alvo normalizado. */
function similarity(query: string, target: string): number {
  if (!query || !target) return 0;
  if (query === target) return 1;
  const qTokens = query.split(" ").filter(Boolean);
  const covered = qTokens.filter(tk => target.includes(tk)).length;
  const coverage = qTokens.length > 0 ? (covered / qTokens.length) * 0.85 : 0;
  const sub = target.includes(query) || query.includes(target) ? 0.85 : 0;
  return Math.min(0.9, Math.max(coverage, sub));
}

type StoreCandidate = { store: ClientStore; score: number };

/** Ranqueia as lojas da campanha para um nome colado. */
function rankStores(rawQuery: string, stores: ClientStore[]): StoreCandidate[] {
  const q = normStoreText(rawQuery);
  if (!q) return [];
  const scored = stores.map(store => {
    const name = normStoreText(store.name);
    const nick = normStoreText((store as any).nickname);
    let score = Math.max(similarity(q, name), similarity(q, nick));
    // Desempate leve por cidade/UF citada na query
    const city = normStoreText(store.city);
    const state = normStoreText(store.state);
    if (score > 0 && score < 1) {
      if (city && q.includes(city)) score = Math.min(0.95, score + 0.05);
      if (state && q.split(" ").includes(state)) score = Math.min(0.95, score + 0.02);
    }
    const rawCombined = `${store.name ?? ""} ${(store as any).nickname ?? ""}`.toLowerCase();
    if (rawCombined.includes("quiosque") || rawCombined.includes("maxi")) score -= 0.15;
    return { store, score };
  });
  return scored.filter(c => c.score > 0.2).sort((a, b) => b.score - a.score);
}

/** Migrate legacy single-filter template to multi-filter format */
function migrateTemplate(tpl: any): { filtros: AutomationFilter[]; condicoes: FilterCondition[]; operation: Operation } {
  if (tpl.filter_field === "__multi_v2__") {
    try {
      const parsed = JSON.parse(tpl.filter_value);
      const op: Operation = parseFieldOperation(parsed.operation);
      return { filtros: parsed.filtros || [], condicoes: parsed.condicoes || [], operation: op };
    } catch {
      return { filtros: [createEmptyFilter()], condicoes: [], operation: "multiply" };
    }
  }
  // Legacy single filter
  return {
    filtros: [{
      id: crypto.randomUUID(),
      campo: tpl.filter_field,
      operador: "igual" as FilterOperator,
      valor: tpl.filter_value,
    }],
    condicoes: [],
    operation: "multiply",
  };
}

const OPERATOR_LABELS: Record<FilterOperator, string> = {
  igual: "é igual a",
  diferente: "é diferente de",
  contem: "contém",
  nao_contem: "não contém",
};

/** Extract display name and type from raw client custom_field label ("Name|type"). */
function parseCustomFieldLabel(raw: string): { name: string; type: "text" | "number" | "date" | "boolean" } {
  if (!raw) return { name: "", type: "text" };
  const [name, t] = raw.split("|");
  const type = (t as any) || "text";
  return {
    name: name || "",
    type: ["text", "number", "date", "boolean"].includes(type) ? type : "text",
  };
}

// AutomationKind imported from useAutomationTemplates

/* ─── Component ──────────────────────────────────────────── */

export default function MatrixAutomationDialog({
  open, onOpenChange, campaignId, clientId,
  stores, pieces, kits, kitPieces, qtyMap,
  customFieldLabels, onComplete,
  isNegotiationView = false, negotiationSupplierId = null,
  isAdjustmentView = false, adjustmentId = null,
  runBulkWithHistory,
}: Props) {
  const { t } = useTranslation();
  const rateioOptions = { isNegotiationView, negotiationSupplierId, isAdjustmentView, adjustmentId };
  const applyBulk = useCallback(async (
    label: string,
    upserts: { campaignId: string; storeId: string; pieceId: string; quantity: number }[],
    deletes: { campaignId: string; storeId: string; pieceId: string }[],
  ) => {
    if (runBulkWithHistory) return runBulkWithHistory(label, upserts, deletes);
    return applyRateioBulk(upserts, deletes, rateioOptions);
  }, [runBulkWithHistory, rateioOptions]);


  const [mainTab, setMainTab] = useState<string>("new");
  const [step, setStep] = useState<1 | 2>(1);

  // Multi-filter state
  const [filterGroup, setFilterGroup] = useState<FilterGroup>({
    filtros: [createEmptyFilter()],
    condicoes: [],
  });

  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [itemSearch, setItemSearch] = useState("");
  const [excludedSearch, setExcludedSearch] = useState("");

  // Bulk-add by piece location (kind === "fixed" only)
  const [bulkLoc, setBulkLoc] = useState("");
  const [bulkQty, setBulkQty] = useState(1);

  // Automation kind: 'fixed' = quantity per item; 'by_field' = computed from store_field
  const [kind, setKind] = useState<AutomationKind>("fixed");
  const [baseField, setBaseField] = useState<string>("");
  const [operation, setOperation] = useState<Operation>("multiply");

  // Replacement mode state
  const [replacementPieceId, setReplacementPieceId] = useState<string>("");
  const [replacementSourceQtys, setReplacementSourceQtys] = useState<number[]>([]);
  const [replacementTargetQty, setReplacementTargetQty] = useState<number>(1);
  const [replaceAnyNonZero, setReplaceAnyNonZero] = useState<boolean>(false);
  const [replacementPieceSearch, setReplacementPieceSearch] = useState<string>("");

  // Copy-from mode state (source column: one piece OR one kit)
  const [copySourceType, setCopySourceType] = useState<"piece" | "kit">("piece");
  const [copySourceId, setCopySourceId] = useState<string>("");
  const [copySourceOpen, setCopySourceOpen] = useState(false);

  // Store-list mode state
  const [slTargetType, setSlTargetType] = useState<"piece" | "kit">("piece");
  const [slTargetId, setSlTargetId] = useState<string>("");
  const [slTargetOpen, setSlTargetOpen] = useState(false);
  const [slQty, setSlQty] = useState<number>(1);
  const [slText, setSlText] = useState<string>("");
  const [slOthers, setSlOthers] = useState<"empty" | "keep">("empty");
  const [slStrategy, setSlStrategy] = useState<"replace" | "keep" | "sum">("replace");
  const [slReview, setSlReview] = useState(false);
  /** índice da linha colada -> storeId escolhido, ou "__ignore__" */
  const [slChoices, setSlChoices] = useState<Record<number, string>>({});
  const [slIgnoredNames, setSlIgnoredNames] = useState<string[]>([]);
  const [slOpenPicker, setSlOpenPicker] = useState<number | null>(null);
  /** chaves dos campos exibidos ao escolher/conferir lojas (só apresentação) */
  const [slDisplayFields, setSlDisplayFields] = useState<string[]>(["city", "state"]);

  // Adjust-existing mode state (items reuse selectedItems)
  const [adjustOp, setAdjustOp] = useState<FieldOperation>("multiply");
  const [adjustValue, setAdjustValue] = useState<string>("2");
  const [adjustSummary, setAdjustSummary] = useState<{ cells: number; stores: number; kept: number } | null>(null);

  // Reset operation when leaving by_field mode
  useEffect(() => {
    if (kind !== "by_field") setOperation("multiply");
    if (kind !== "copy_from") {
      setCopySourceId("");
      setCopySourceType("piece");
    }
    if (kind !== "replacement") {
      setReplacementPieceId("");
      setReplacementSourceQtys([]);
      setReplacementTargetQty(1);
      setReplaceAnyNonZero(false);
      setReplacementPieceSearch("");
    }
    if (kind !== "store_list") {
      setSlReview(false);
      setSlChoices({});
      setSlIgnoredNames([]);
      setSlOpenPicker(null);
    }
  }, [kind]);

  // Step 2 state
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [outsideActions, setOutsideActions] = useState<Record<string, OutsideFilterAction>>({});
  const [executing, setExecuting] = useState(false);
  const [executionStatus, setExecutionStatus] = useState<{
    step: number;
    totalSteps: number;
    label: string;
    details?: string;
  } | null>(null);

  // Overwrite dialog state
  const [overwriteDialog, setOverwriteDialog] = useState<{ open: boolean; count: number }>({ open: false, count: 0 });


  // Save template state
  const [saveName, setSaveName] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);

  // Group state
  const [newGroupName, setNewGroupName] = useState("");
  const [addingTemplateToGroup, setAddingTemplateToGroup] = useState<string | null>(null);

  // Group run review/error state
  const [reviewDialog, setReviewDialog] = useState<{ open: boolean; groupId: string; groupName: string; validations: TemplateValidation[] }>({
    open: false, groupId: "", groupName: "", validations: [],
  });
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; groupName: string; groupId: string; results: GroupRunResult[] }>({
    open: false, groupName: "", groupId: "", results: [],
  });

  // Hook
  const {
    templates, saveTemplate, updateTemplate, deleteTemplate,
    groups, saveGroup, deleteGroup,
    groupItems, addToGroup, removeFromGroup, toggleGroupItem,
  } = useAutomationTemplates(campaignId);

  // Editing state: when set, "salvar" updates this template instead of creating a new one
  const [editingId, setEditingId] = useState<string | null>(null);

  // Import-from-other-campaign dialog
  const [importDialog, setImportDialog] = useState<{ open: boolean; mode: "templates" | "groups" }>({ open: false, mode: "templates" });

  // Reset on open
  useEffect(() => {
    if (open) {
      setMainTab("new");
      setStep(1);
      setFilterGroup({ filtros: [createEmptyFilter()], condicoes: [] });
      setSelectedItems([]);
      setItemSearch("");
      setExcludedSearch("");
      setPreview([]);
      setOutsideActions({});
      setShowSaveInput(false);
      setSaveName("");
      setNewGroupName("");
      setAddingTemplateToGroup(null);
      setOverwriteDialog({ open: false, count: 0 });
      setKind("fixed");
      setBaseField("");
      setOperation("multiply");
      setReplacementPieceId("");
      setReplacementSourceQtys([]);
      setReplacementTargetQty(1);
      setReplaceAnyNonZero(false);
      setReplacementPieceSearch("");
      setCopySourceId("");
      setCopySourceType("piece");
      setCopySourceOpen(false);
      setEditingId(null);
      setBulkLoc("");
      setBulkQty(1);
      setAdjustOp("multiply");
      setAdjustValue("2");
      setAdjustSummary(null);
    }
  }, [open]);

  // Numeric fields available as the multiplication base (showcase_count + custom Number fields)
  const numericFields = useMemo(() => {
    const list: { key: string; label: string }[] = [
      { key: "showcase_count", label: "Qtd. Vitrines" },
    ];
    for (const cf of customFieldLabels) {
      const parsed = parseCustomFieldLabel(cf.label);
      if (parsed.type === "number") {
        list.push({ key: cf.key, label: parsed.name || cf.label });
      }
    }
    return list;
  }, [customFieldLabels]);

  // All filterable fields
  const allFilterFields = useMemo(() => {
    const standard: { key: string; label: string }[] = [
      { key: "name", label: t("automation.fieldName") },
      { key: "nickname", label: t("automation.fieldNickname") },
      { key: "store_code", label: t("automation.fieldStoreCode") },
      { key: "city", label: t("automation.fieldCity") },
      { key: "state", label: t("automation.fieldState") },
      { key: "store_model", label: t("automation.fieldModel") },
      { key: "neighborhood", label: t("automation.fieldNeighborhood") },
      { key: "country", label: t("automation.fieldCountry") },
      { key: "showcase_count", label: "Qtd. Vitrines" },
    ];
    const custom = customFieldLabels.map(f => ({ key: f.key, label: f.label }));
    return [...standard, ...custom];
  }, [customFieldLabels, t]);

  // Get unique values for a given field
  const getFieldValues = useCallback((campo: string): string[] => {
    if (!campo) return [];
    return [...new Set(
      stores.map(s => String((s as any)[campo] ?? "")).filter(Boolean)
    )].sort();
  }, [stores]);

  // Filtered stores (real-time count)
  const matchingStores = useMemo(() => filtrarLojas(stores, filterGroup), [stores, filterGroup]);

  // Replacement: compute qty distribution for selected piece
  const replacementQtyDistribution = useMemo(() => {
    if (kind !== "replacement" || !replacementPieceId) return [] as { qty: number; count: number }[];
    const countMap = new Map<number, number>();
    for (const store of stores) {
      const qty = qtyMap[`${store.id}-${replacementPieceId}`] || 0;
      if (qty > 0) countMap.set(qty, (countMap.get(qty) || 0) + 1);
    }
    return Array.from(countMap.entries())
      .map(([qty, count]) => ({ qty, count }))
      .sort((a, b) => a.qty - b.qty);
  }, [kind, replacementPieceId, stores, qtyMap]);

  // Replacement: stores affected by current selection
  const replacementAffectedStores = useMemo(() => {
    if (kind !== "replacement" || !replacementPieceId) return [] as ClientStore[];
    return stores.filter(store => {
      const currentQty = qtyMap[`${store.id}-${replacementPieceId}`] || 0;
      if (replaceAnyNonZero) return currentQty > 0;
      return replacementSourceQtys.includes(currentQty);
    });
  }, [kind, replacementPieceId, stores, qtyMap, replaceAnyNonZero, replacementSourceQtys]);

  // Filter update helpers
  const updateFilter = (index: number, patch: Partial<AutomationFilter>) => {
    setFilterGroup(prev => ({
      ...prev,
      filtros: prev.filtros.map((f, i) => i === index ? { ...f, ...patch } : f),
    }));
  };

  const removeFilter = (index: number) => {
    setFilterGroup(prev => {
      const newFiltros = prev.filtros.filter((_, i) => i !== index);
      const newCondicoes = [...prev.condicoes];
      if (index === 0) {
        newCondicoes.splice(0, 1);
      } else {
        newCondicoes.splice(index - 1, 1);
      }
      return { filtros: newFiltros, condicoes: newCondicoes };
    });
  };

  const addFilter = () => {
    setFilterGroup(prev => ({
      filtros: [...prev.filtros, createEmptyFilter()],
      condicoes: [...prev.condicoes, "E"],
    }));
  };

  const updateCondition = (index: number, value: FilterCondition) => {
    setFilterGroup(prev => ({
      ...prev,
      condicoes: prev.condicoes.map((c, i) => i === index ? value : c),
    }));
  };

  // Available items for search
  const availableItems = useMemo(() => {
    // Only items shown in the Rateio grid: standalone pieces + kits (no kit components), by code
    const all: { id: string; type: "piece" | "kit"; code: number; name: string }[] = [
      ...pieces.filter(p => !p.kit_only).map(p => ({ id: p.id, type: "piece" as const, code: p.code, name: p.name })),
      ...kits.map(k => ({ id: k.id, type: "kit" as const, code: k.code, name: k.name })),
    ].sort((a, b) => (a.code ?? 0) - (b.code ?? 0));
    const usedIds = new Set(selectedItems.map(i => `${i.type}-${i.id}`));
    return all.filter(i => {
      if (usedIds.has(`${i.type}-${i.id}`)) return false;
      if (!itemSearch) return true;
      const s = itemSearch.toLowerCase();
      return String(i.code).includes(s) || i.name.toLowerCase().includes(s);
    });
  }, [pieces, kits, selectedItems, itemSearch]);

  // Copy-from: all pieces + kits available as SOURCE column
  const copySourceOptions = useMemo(() => ([
    ...pieces.map(p => ({ id: p.id, type: "piece" as const, code: p.code, name: p.name })),
    ...kits.map(k => ({ id: k.id, type: "kit" as const, code: k.code, name: k.name })),
  ]), [pieces, kits]);

  const copySourceLabel = useMemo(() => {
    if (!copySourceId) return "";
    const opt = copySourceOptions.find(o => o.id === copySourceId && o.type === copySourceType);
    if (!opt) return "";
    return `${opt.type === "kit" ? "Kit" : "Peça"} ${opt.code} — ${opt.name}`;
  }, [copySourceOptions, copySourceId, copySourceType]);

  // Distinct piece locations for bulk-add shortcut
  const pieceLocations = useMemo(() => (
    [...new Set(pieces.map(p => String(p.category ?? "").trim().toUpperCase()).filter(Boolean))].sort()
  ), [pieces]);

  const addItem = (item: typeof availableItems[0]) => {
    setSelectedItems(prev => [...prev, { ...item, quantity: 1 }]);
    setItemSearch("");
  };

  const addAllByLocation = () => {
    if (!bulkLoc) { toast.error("Escolha uma Localização na Loja."); return; }
    const target = bulkLoc.trim().toUpperCase();
    const used = new Set(selectedItems.map(i => `${i.type}-${i.id}`));
    const newItems = pieces
      .filter(p => !p.kit_only && String(p.category ?? "").trim().toUpperCase() === target)
      .filter(p => !used.has(`piece-${p.id}`))
      .map(p => ({
        id: p.id,
        type: "piece" as const,
        code: p.code,
        name: p.name,
        quantity: Math.max(1, Number(bulkQty) || 1),
      }));
    if (newItems.length === 0) {
      toast.info("Nenhuma peça nova nessa localização (podem já estar na lista).");
      return;
    }
    setSelectedItems(prev => [...prev, ...newItems]);
    toast.success(`${newItems.length} peça(s) de "${target}" adicionada(s) com ${Math.max(1, Number(bulkQty) || 1)} un.`);
  };

  const removeItem = (idx: number) => {
    setSelectedItems(prev => prev.filter((_, i) => i !== idx));
  };

  const updateItemQty = (idx: number, qty: number) => {
    setSelectedItems(prev => prev.map((item, i) => i === idx ? { ...item, quantity: Math.max(1, qty) } : item));
  };

  // Resolve items to piece-level changes (FIXED mode)
  const resolveItemsToPieces = useCallback((items: SelectedItem[]): { pieceId: string; pieceName: string; quantity: number }[] => {
    const result: { pieceId: string; pieceName: string; quantity: number }[] = [];
    for (const item of items) {
      if (item.type === "piece") {
        result.push({ pieceId: item.id, pieceName: item.name, quantity: Math.ceil(item.quantity) });
      } else {
        const components = kitPieces.filter(kp => kp.kit_id === item.id);
        if (components.length === 0) {
          console.warn("Kit has no components — falling back to kit.id as piece_id", { kitId: item.id, kitName: item.name });
          result.push({
            pieceId: item.id,
            pieceName: `[KIT sem componentes] ${item.name}`,
            quantity: Math.ceil(item.quantity),
          });
          continue;
        }
        for (const comp of components) {
          const piece = pieces.find(p => p.id === comp.piece_id);
          const existing = result.find(r => r.pieceId === comp.piece_id);
          const addQty = item.quantity * comp.quantity;
          if (existing) {
            existing.quantity += addQty;
          } else {
            result.push({
              pieceId: comp.piece_id,
              pieceName: piece?.name || `Peça ${comp.piece_id.slice(0, 6)}`,
              quantity: addQty,
            });
          }
        }
      }
    }
    // Final ceil pass to ensure no decimals leak through (kit aggregates above use raw sums).
    return result.map(r => ({ ...r, quantity: Math.ceil(r.quantity) }));
  }, [kitPieces, pieces]);

  /**
   * Resolve items computed from a numeric store field (BY_FIELD mode).
   * Supports two operations:
   *   - multiply: Math.ceil(item.quantity * baseValue)
   *   - divide:   Math.ceil(baseValue / item.quantity)  (divides the store
   *               field value by the user-provided factor; rounds UP, e.g.
   *               12/3 → 4, 8/3 → 3)
   * Returns [] when the store has no valid numeric value (or division-by-zero) —
   * the store is then skipped entirely from the automation.
   */
  const resolveItemsForStore = useCallback(
    (items: SelectedItem[], store: ClientStore, field: string, op: Operation = "multiply"): { pieceId: string; pieceName: string; quantity: number }[] => {
      const raw = (store as any)[field];
      const baseValue = Number(raw);
      if (!Number.isFinite(baseValue) || baseValue <= 0) return [];
      const computed = items.map(it => {
        const factor = Number(it.quantity);
        if (!Number.isFinite(factor) || factor <= 0) return { ...it, quantity: 0 };
        return { ...it, quantity: computeFieldQuantity(baseValue, factor, op) };
      }).filter(it => it.quantity > 0);
      return resolveItemsToPieces(computed);
    },
    [resolveItemsToPieces],
  );

  /**
   * Kit quantity for a store — SAME formula used by RateioTabV2's kitQtyMap:
   * the minimum, across kit components, of floor(pieceQty / componentQty).
   */
  const kitQtyForStore = useCallback((kitId: string, storeId: string): number => {
    const comps = kitPieces.filter(kp => kp.kit_id === kitId);
    if (comps.length === 0) return 0;
    let min = Infinity;
    for (const kp of comps) {
      const base = qtyMap[`${storeId}-${kp.piece_id}`] || 0;
      const q = Math.floor(base / (kp.quantity || 1));
      if (q < min) min = q;
    }
    return min === Infinity ? 0 : min;
  }, [kitPieces, qtyMap]);

  const pieceLabelById = useCallback((id: string) => {
    const p = pieces.find(x => x.id === id);
    return p ? `${p.code} ${p.name}` : `Peça ${id.slice(0, 6)}`;
  }, [pieces]);

  /** ADJUST_EXISTING: changes for the given stores (only cells that already have quantity). */
  const computeAdjust = useCallback((storeList: ClientStore[], items: SelectedItem[], cfg: AdjustConfig) =>
    buildAdjustChanges({ storeIds: storeList.map(s => s.id), items, kitPieces, qtyMap, pieceLabel: pieceLabelById, config: cfg }),
  [kitPieces, qtyMap, pieceLabelById]);

  const adjustConflicts = useMemo(
    () => (kind === "adjust_existing" ? findAdjustConflicts(selectedItems, kitPieces) : []),
    [kind, selectedItems, kitPieces],
  );
  const adjustValueNum = Number(String(adjustValue).replace(",", "."));

  /** Read the numeric value of the SOURCE column (piece or kit) for one store. */
  const readCopySourceValue = useCallback(
    (storeId: string, srcType: "piece" | "kit", srcId: string): number => {
      if (!srcId) return 0;
      return srcType === "kit"
        ? kitQtyForStore(srcId, storeId)
        : (qtyMap[`${storeId}-${srcId}`] || 0);
    },
    [kitQtyForStore, qtyMap],
  );

  /**
   * COPY_FROM mode: write the source value V into each destination item.
   * Destination piece → V. Destination kit → each component gets V * componentQty.
   * Zeros are preserved (they become deletes / zeroing downstream).
   */
  const resolveItemsForCopy = useCallback(
    (items: SelectedItem[], store: ClientStore, srcType: "piece" | "kit", srcId: string) => {
      if (!srcId) return [] as { pieceId: string; pieceName: string; quantity: number }[];
      const v = readCopySourceValue(store.id, srcType, srcId);
      const map = new Map<string, { pieceId: string; pieceName: string; quantity: number }>();
      const push = (pieceId: string, pieceName: string, quantity: number) => {
        const cur = map.get(pieceId);
        if (cur) cur.quantity += quantity;
        else map.set(pieceId, { pieceId, pieceName, quantity });
      };
      for (const item of items) {
        if (item.type === "piece") {
          push(item.id, item.name, v);
        } else {
          const comps = kitPieces.filter(kp => kp.kit_id === item.id);
          for (const kp of comps) {
            const piece = pieces.find(p => p.id === kp.piece_id);
            push(kp.piece_id, piece?.name || `Peça ${kp.piece_id.slice(0, 6)}`, v * (kp.quantity || 1));
          }
        }
      }
      return Array.from(map.values()).map(r => ({
        ...r,
        pieceName: `${r.pieceName} ← origem: ${v}`,
        quantity: Math.max(0, Math.ceil(r.quantity)),
      }));
    },
    [readCopySourceValue, kitPieces, pieces],
  );

  // Compute resolved pieces for a single store, respecting current `kind`/`baseField`/`operation`.
  const resolveForStore = useCallback(
    (
      store: ClientStore,
      items: SelectedItem[],
      k: AutomationKind,
      bf: string,
      op: Operation = "multiply",
      srcType: "piece" | "kit" = copySourceType,
      srcId: string = copySourceId,
    ) => {
      if (k === "by_field") {
        if (!bf) return [];
        return resolveItemsForStore(items, store, bf, op);
      }
      if (k === "copy_from") {
        return resolveItemsForCopy(items, store, srcType, srcId);
      }
      return resolveItemsToPieces(items);
    },
    [resolveItemsForStore, resolveItemsToPieces, resolveItemsForCopy, copySourceType, copySourceId],
  );

  /* ─── STORE_LIST: matching, conferência e preview ─── */

  const slTargetLabel = useMemo(() => {
    if (!slTargetId) return "";
    const opt = copySourceOptions.find(o => o.id === slTargetId && o.type === slTargetType);
    return opt ? `${opt.type === "kit" ? "Kit" : "Peça"} ${opt.code} — ${opt.name}` : "";
  }, [copySourceOptions, slTargetId, slTargetType]);

  const slLines = useMemo(
    () => slText.split("\n").map(l => l.trim()).filter(Boolean),
    [slText],
  );

  /** Campos disponíveis para exibição na conferência/preview (padrão + personalizados). */
  const slDisplayOptions = useMemo(() => {
    const standard = [
      { key: "city", label: "Cidade" },
      { key: "state", label: "Estado" },
      { key: "neighborhood", label: "Bairro" },
      { key: "cnpj", label: "CNPJ" },
      { key: "store_code", label: "Código" },
      { key: "store_model", label: "Modelo" },
      { key: "manager_name", label: "Gerente" },
      { key: "nickname", label: "Apelido" },
    ];
    const custom = customFieldLabels.map(f => ({
      key: f.key,
      label: parseCustomFieldLabel(f.label).name || f.label,
    }));
    return [...standard, ...custom];
  }, [customFieldLabels]);

  /** "Cidade: Campinas · Estado: SP · Campo X: valor" (omite vazios). */
  const slFieldsText = useCallback((store: ClientStore): string => {
    const parts: string[] = [];
    for (const key of slDisplayFields) {
      const def = slDisplayOptions.find(o => o.key === key);
      if (!def) continue;
      const raw = (store as any)[key];
      const val = raw == null ? "" : String(raw).trim();
      if (!val) continue;
      parts.push(`${def.label}: ${val}`);
    }
    return parts.join(" · ");
  }, [slDisplayFields, slDisplayOptions]);

  /** Nome da loja + campos escolhidos. */
  const slStoreLabel = useCallback((store: ClientStore): string => {
    const extra = slFieldsText(store);
    return extra ? `${store.name} — ${extra}` : store.name;
  }, [slFieldsText]);

  const slMatches = useMemo(() => (
    slLines.map(line => {
      const candidates = rankStores(line, stores).slice(0, 8);
      const top = candidates[0];
      const second = candidates[1];
      // Nunca escolher automaticamente quando há empate no topo (ex.: lojas homônimas)
      const tiedTop = !!top && !!second && second.score >= Math.min(top.score, 0.999);
      const auto = !!top && top.score >= 1 && !tiedTop && (!second || second.score < 0.75);
      return { line, candidates, auto, suggestion: top?.store.id ?? "" };
    })
  ), [slLines, stores]);

  const slConflicts = useMemo(() => {
    const counts = new Map<string, number>();
    Object.values(slChoices).forEach(v => {
      if (v && v !== "__ignore__") counts.set(v, (counts.get(v) ?? 0) + 1);
    });
    return new Set(Array.from(counts.entries()).filter(([, n]) => n > 1).map(([id]) => id));
  }, [slChoices]);

  const slUnresolved = useMemo(
    () => slMatches.filter((_, i) => !slChoices[i]).length,
    [slMatches, slChoices],
  );

  const openStoreListReview = () => {
    if (!slTargetId) { toast.error("Selecione a peça ou kit de destino."); return; }
    if (!Number.isFinite(slQty) || slQty < 1) { toast.error("Informe uma quantidade >= 1."); return; }
    if (slLines.length === 0) { toast.error("Cole ao menos um nome de loja."); return; }
    const initial: Record<number, string> = {};
    slMatches.forEach((m, i) => { if (m.auto) initial[i] = m.suggestion; });
    setSlChoices(initial);
    setSlReview(true);
  };

  const buildStoreListPreview = () => {
    if (slUnresolved > 0) { toast.error("Resolva todas as linhas antes de continuar."); return; }
    if (slConflicts.size > 0) { toast.error("Há duas linhas apontando para a mesma loja."); return; }

    const opt = copySourceOptions.find(o => o.id === slTargetId && o.type === slTargetType);
    if (!opt) { toast.error("Peça/kit de destino inválido."); return; }

    const resolved = resolveItemsToPieces([
      { id: opt.id, type: opt.type, code: opt.code, name: opt.name, quantity: slQty },
    ]);
    if (resolved.length === 0) { toast.error("O destino não possui peças para aplicar."); return; }

    const matchedIds = new Set(
      Object.values(slChoices).filter(v => v && v !== "__ignore__"),
    );
    const ignored = slMatches
      .filter((_, i) => slChoices[i] === "__ignore__")
      .map(m => m.line);

    const rows: PreviewRow[] = [];
    const actions: Record<string, OutsideFilterAction> = {};

    for (const store of stores) {
      const isMatched = matchedIds.has(store.id);
      for (const rp of resolved) {
        const currentQty = qtyMap[`${store.id}-${rp.pieceId}`] || 0;
        if (isMatched) {
          let newQty = rp.quantity;
          if (slStrategy === "keep" && currentQty > 0) newQty = currentQty;
          if (slStrategy === "sum") newQty = currentQty + rp.quantity;
          rows.push({
            storeId: store.id, storeName: slStoreLabel(store), group: "update",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty, action: "keep",
          });
        } else if (currentQty > 0) {
          const action: OutsideFilterAction = slOthers === "empty" ? "zero" : "keep";
          actions[`${store.id}-${rp.pieceId}`] = action;
          rows.push({
            storeId: store.id, storeName: slStoreLabel(store), group: "outside_with_value",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty: 0, action,
          });
        } else {
          rows.push({
            storeId: store.id, storeName: slStoreLabel(store), group: "ignored",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty: 0, newQty: 0, action: "keep",
          });
        }
      }
    }

    setSlIgnoredNames(ignored);
    setPreview(rows);
    setOutsideActions(actions);
    setSlReview(false);
    setStep(2);
  };

  // Check for overwrite before preview

  const handlePreviewClick = async () => {
    // Replacement mode → build preview rows and go to step 2
    if (kind === "replacement") {
      if (!replacementPieceId) { toast.error("Selecione a peça."); return; }
      if (!Number.isFinite(replacementTargetQty) || replacementTargetQty < 0) {
        toast.error("Informe a quantidade de substituição (>= 0)."); return;
      }
      if (!replaceAnyNonZero && replacementSourceQtys.length === 0) {
        toast.error("Selecione ao menos uma quantidade de origem ou marque \"qualquer valor diferente de 0\"."); return;
      }
      const piece = pieces.find(p => p.id === replacementPieceId);
      const pieceName = piece ? `${piece.code} — ${piece.name}` : "Peça";
      const rows: PreviewRow[] = replacementAffectedStores.map(store => ({
        storeId: store.id,
        storeName: store.name,
        group: "update" as const,
        pieceId: replacementPieceId,
        pieceName,
        currentQty: qtyMap[`${store.id}-${replacementPieceId}`] || 0,
        newQty: replacementTargetQty,
        action: "keep" as const,
      }));
      if (rows.length === 0) {
        toast.error("Nenhuma loja corresponde aos critérios.");
        return;
      }
      setPreview(rows);
      setOutsideActions({});
      setStep(2);
      return;
    }

    const validFilters = filterGroup.filtros.filter(f => f.campo && f.valor);
    if (selectedItems.length === 0) {
      toast.error(t("automation.fillAllFields"));
      return;
    }

    if (kind === "by_field" && !baseField) {
      toast.error("Selecione o campo base para o cálculo.");
      return;
    }

    if (kind === "copy_from" && !copySourceId) {
      toast.error("Selecione a peça/kit de ORIGEM.");
      return;
    }

    if (kind === "adjust_existing") {
      if (!isValidAdjustValue(adjustValueNum)) { toast.error("Informe um valor maior que zero."); return; }
      if (adjustConflicts.length > 0) { toast.error("Resolva os itens marcados em duplicidade (peça dentro de kit marcado)."); return; }
      const filteredStores = filtrarLojas(stores, filterGroup);
      const nameById = new Map(stores.map(s => [s.id, s.name]));
      const { changes, storesWithoutQty } = computeAdjust(filteredStores, selectedItems, { operation: adjustOp, value: adjustValueNum });
      if (changes.length === 0) { toast.info("Nenhuma quantidade existente muda com esta operação."); return; }
      setPreview(changes.map(c => ({
        storeId: c.storeId, storeName: nameById.get(c.storeId) || "", group: "update" as const,
        pieceId: c.pieceId, pieceName: c.label, currentQty: c.before, newQty: c.after, action: "keep" as const,
      })));
      setAdjustSummary({ cells: changes.length, stores: new Set(changes.map(c => c.storeId)).size, kept: storesWithoutQty });
      setOutsideActions({});
      setStep(2);
      return;
    }

    // Check for custom field validity
    for (const filtro of validFilters) {
      if (filtro.campo.startsWith("custom_field_")) {
        const { data: clientData } = await supabase.from("clients").select("*").eq("id", clientId).single();
        if (!clientData) { toast.error(t("automation.clientNotFound")); return; }
        const fieldDef = customFieldLabels.find(f => f.key === filtro.campo);
        if (!fieldDef) { toast.error(t("automation.fieldRemoved", { field: filtro.campo })); return; }
        const labelKey = `custom_field_${fieldDef.index}_label` as keyof typeof clientData;
        if (!clientData[labelKey]) {
          toast.error(t("automation.fieldRemoved", { field: fieldDef.label }));
          return;
        }
      }
    }

    // Check overwrite
    const filtered = filtrarLojas(stores, filterGroup);
    let overwriteCount = 0;
    for (const store of filtered) {
      const resolvedPieces = resolveForStore(store, selectedItems, kind, baseField, operation);
      for (const rp of resolvedPieces) {
        const currentQty = qtyMap[`${store.id}-${rp.pieceId}`] || 0;
        if (currentQty > 0) overwriteCount++;
      }
    }

    if (overwriteCount > 0) {
      setOverwriteDialog({ open: true, count: overwriteCount });
      return;
    }

    executePreview("keep");
  };

  const executePreview = (strategy: "keep" | "replace" | "sum") => {
    const filtered = filtrarLojas(stores, filterGroup);
    const filteredIds = new Set(filtered.map(s => s.id));
    const nonMatchingStores = stores.filter(s => !filteredIds.has(s.id));

    // For non-matching stores, in by_field mode we still need a "default" piece list
    // to know which pieces could conflict — pre-resolve assuming factor=1 (a virtual store).
    const fallbackPieces = resolveItemsToPieces(selectedItems);

    const rows: PreviewRow[] = [];
    const actions: Record<string, OutsideFilterAction> = {};

    for (const store of filtered) {
      const resolvedPieces = resolveForStore(store, selectedItems, kind, baseField, operation);
      // by_field: store sem valor numérico válido cai como ignorada (1 linha agregada)
      if (resolvedPieces.length === 0 && kind === "by_field") {
        rows.push({
          storeId: store.id,
          storeName: store.name,
          group: "ignored",
          pieceId: "__no_value__",
          pieceName: `(sem valor em ${baseField})`,
          currentQty: 0,
          newQty: 0,
          action: "keep",
        });
        continue;
      }
      for (const rp of resolvedPieces) {
        const currentQty = qtyMap[`${store.id}-${rp.pieceId}`] || 0;
        if (strategy === "keep" && currentQty > 0) {
          rows.push({
            storeId: store.id, storeName: store.name, group: "update",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty: currentQty, action: "keep",
          });
        } else if (strategy === "sum" && currentQty > 0) {
          rows.push({
            storeId: store.id, storeName: store.name, group: "update",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty: currentQty + rp.quantity, action: "keep",
          });
          // newQty já contém currentQty + quantidade nova — handleExecute usa newQty diretamente
        } else {
          rows.push({
            storeId: store.id, storeName: store.name, group: "update",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty: rp.quantity, action: "keep",
          });
        }
      }
    }

    for (const store of nonMatchingStores) {
      for (const rp of fallbackPieces) {
        const currentQty = qtyMap[`${store.id}-${rp.pieceId}`] || 0;
        if (currentQty > 0) {
          const key = `${store.id}-${rp.pieceId}`;
          actions[key] = "keep";
          rows.push({
            storeId: store.id, storeName: store.name, group: "outside_with_value",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty, newQty: 0, action: "keep",
          });
        } else {
          rows.push({
            storeId: store.id, storeName: store.name, group: "ignored",
            pieceId: rp.pieceId, pieceName: rp.pieceName,
            currentQty: 0, newQty: 0, action: "keep",
          });
        }
      }
    }

    setPreview(rows);
    setOutsideActions(actions);
    setStep(2);
  };

  // Counts
  const updateRows = preview.filter(r => r.group === "update");
  const outsideRows = preview.filter(r => r.group === "outside_with_value");
  const ignoredCount = preview.filter(r => r.group === "ignored").length;
  const uniqueUpdateStores = new Set(updateRows.map(r => r.storeId)).size;
  const uniqueOutsideStores = new Set(outsideRows.map(r => r.storeId)).size;

  // Excluded rows (ignored + outside_with_value) for the review-only section
  const excludedRows = useMemo(() => {
    const search = excludedSearch.trim().toLowerCase();
    return preview
      .filter(r => r.group === "ignored" || r.group === "outside_with_value")
      .filter(r => !search || r.storeName.toLowerCase().includes(search));
  }, [preview, excludedSearch]);
  const excludedCount = excludedRows.length;

  const setAllOutside = (action: OutsideFilterAction) => {
    const updated = { ...outsideActions };
    outsideRows.forEach(r => { updated[`${r.storeId}-${r.pieceId}`] = action; });
    setOutsideActions(updated);
  };

  // Execute replacement (reusable for single + group)
  const executeReplacementMulti = async (
    pieceId: string,
    sourceQtys: number[],
    targetQty: number,
    anyNonZero: boolean,
  ): Promise<{ updated: number }> => {
    const affected = stores.filter(store => {
      const currentQty = qtyMap[`${store.id}-${pieceId}`] || 0;
      if (anyNonZero) return currentQty > 0;
      return sourceQtys.includes(currentQty);
    });
    if (affected.length === 0) return { updated: 0 };

    if (targetQty > 0) {
      const upserts = affected.map(s => ({
        campaignId, storeId: s.id, pieceId, quantity: targetQty,
      }));
      await applyBulk("Automação (intervalo)", upserts, []);
    } else {
      // targetQty === 0 → delete rows
      const dels = affected.map(s => ({ campaignId, storeId: s.id, pieceId }));
      await applyBulk("Automação (zerar)", [], dels);
    }
    return { updated: affected.length };
  };

  const executeAutomationMulti = async (
    fg: FilterGroup,
    items: SelectedItem[],
    k: AutomationKind = "fixed",
    bf: string | null = null,
    op: Operation = "multiply",
    srcType: "piece" | "kit" = "piece",
    srcId: string = "",
    adjust: AdjustConfig | null = null,
  ): Promise<{ updated: number; kept: number; zeroed: number }> => {
    const matching = filtrarLojas(stores, fg);
    if (k === "adjust_existing") {
      if (!adjust || !isValidAdjustValue(adjust.value)) throw new Error("Valor do ajuste inválido.");
      if (findAdjustConflicts(items, kitPieces).length > 0) throw new Error("Peça marcada também está num kit marcado.");
      const { changes } = computeAdjust(matching, items, adjust);
      const ups = changes.filter(c => c.after > 0).map(c => ({ campaignId, storeId: c.storeId, pieceId: c.pieceId, quantity: c.after }));
      const dels = changes.filter(c => c.after <= 0).map(c => ({ campaignId, storeId: c.storeId, pieceId: c.pieceId }));
      if (changes.length > 0) await applyBulk("Automação (ajustar existentes)", ups, dels);
      return { updated: new Set(changes.map(c => c.storeId)).size, kept: 0, zeroed: dels.length };
    }
    const matchingIds = new Set(matching.map(s => s.id));
    const nonMatchingStores = stores.filter(s => !matchingIds.has(s.id));

    const upserts: { campaignId: string; storeId: string; pieceId: string; quantity: number }[] = [];
    const deletes: { campaignId: string; storeId: string; pieceId: string }[] = [];
    let touchedStores = 0;

    for (const store of matching) {
      const resolvedPieces = k === "by_field" && bf
        ? resolveItemsForStore(items, store, bf, op)
        : k === "copy_from"
          ? resolveItemsForCopy(items, store, srcType, srcId)
          : resolveItemsToPieces(items);
      if (resolvedPieces.length === 0) continue;
      touchedStores++;
      for (const rp of resolvedPieces) {
        if (rp.quantity > 0) {
          upserts.push({ campaignId, storeId: store.id, pieceId: rp.pieceId, quantity: rp.quantity });
        } else {
          deletes.push({ campaignId, storeId: store.id, pieceId: rp.pieceId });
        }
      }
    }

    const fallbackPieces = resolveItemsToPieces(items);
    let keepCount = 0;
    for (const store of nonMatchingStores) {
      for (const rp of fallbackPieces) {
        const currentQty = qtyMap[`${store.id}-${rp.pieceId}`] || 0;
        if (currentQty > 0) keepCount++;
      }
    }

    // Deduplicate: same (storeId, pieceId) cannot appear twice in a single upsert.
    // When a kit references the same piece more than once, sum the quantities.
    const dedupMap = new Map<string, typeof upserts[number]>();
    for (const u of upserts) {
      const key = `${u.storeId}-${u.pieceId}`;
      const existing = dedupMap.get(key);
      if (existing) {
        existing.quantity += u.quantity;
      } else {
        dedupMap.set(key, { ...u });
      }
    }
    const dedupedUpserts = Array.from(dedupMap.values());

    await applyBulk("Automação por filtro", dedupedUpserts, deletes);

    return { updated: touchedStores, kept: keepCount, zeroed: 0 };
  };

  // Step 2: Execute with preview-based actions
  const handleExecute = async () => {
    setExecuting(true);
    setExecutionStatus({ step: 1, totalSteps: 4, label: "Validando dados..." });
    try {
      // Validate custom fields
      for (const filtro of filterGroup.filtros) {
        if (filtro.campo.startsWith("custom_field_")) {
          const { data: clientData } = await supabase.from("clients").select("*").eq("id", clientId).single();
          const fieldDef = customFieldLabels.find(f => f.key === filtro.campo);
          if (!clientData || !fieldDef) {
            toast.error(t("automation.fieldRemoved", { field: filtro.campo }));
            setExecuting(false); return;
          }
          const labelKey = `custom_field_${fieldDef.index}_label` as keyof typeof clientData;
          if (!clientData[labelKey]) {
            toast.error(t("automation.fieldRemoved", { field: fieldDef.label }));
            setExecuting(false); setStep(1); return;
          }
        }
      }

      setExecutionStatus({ step: 2, totalSteps: 4, label: "Calculando alterações...", details: "Processando lojas e peças..." });
      const upserts: { campaignId: string; storeId: string; pieceId: string; quantity: number }[] = [];
      const deletes: { campaignId: string; storeId: string; pieceId: string }[] = [];

      for (const row of updateRows) {
        if (row.newQty > 0) {
          upserts.push({ campaignId, storeId: row.storeId, pieceId: row.pieceId, quantity: row.newQty });
        } else {
          deletes.push({ campaignId, storeId: row.storeId, pieceId: row.pieceId });
        }
      }

      let zeroCount = 0;
      let keepCount = 0;
      for (const row of outsideRows) {
        const action = outsideActions[`${row.storeId}-${row.pieceId}`] || "keep";
        if (action === "zero") {
          deletes.push({ campaignId, storeId: row.storeId, pieceId: row.pieceId });
          zeroCount++;
        } else {
          keepCount++;
        }
      }

      // Deduplicate same (storeId, pieceId) entries before upserting (sum quantities).
      const dedupMap = new Map<string, typeof upserts[number]>();
      for (const u of upserts) {
        const key = `${u.storeId}-${u.pieceId}`;
        const existing = dedupMap.get(key);
        if (existing) {
          existing.quantity += u.quantity;
        } else {
          dedupMap.set(key, { ...u });
        }
      }
      const dedupedUpserts = Array.from(dedupMap.values());

      setExecutionStatus({ 
        step: 3, 
        totalSteps: 4, 
        label: "Sincronizando com o banco...", 
        details: `${dedupedUpserts.length} inclusões/alterações e ${deletes.length} exclusões.` 
      });
      await applyBulk("Automação", dedupedUpserts, deletes);

      setExecutionStatus({ step: 4, totalSteps: 4, label: "Finalizando...", details: "Atualizando interface." });
      toast.success(t("automation.successMessage", { updated: uniqueUpdateStores, kept: keepCount, zeroed: zeroCount }));
      if (onComplete) await onComplete();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(t("automation.executionError") + ": " + (err.message || ""));
    } finally {
      setExecuting(false);
      setExecutionStatus(null);
    }
  };

  // Save current config as template (multi-filter format) — creates new OR updates existing
  const handleSaveTemplate = async () => {
    if (!saveName.trim()) return;
    if (kind === "by_field" && !baseField) {
      toast.error("Selecione o campo base para o cálculo.");
      return;
    }
    if (kind === "replacement") {
      if (!replacementPieceId) { toast.error("Selecione a peça."); return; }
      if (!replaceAnyNonZero && replacementSourceQtys.length === 0) {
        toast.error("Selecione ao menos uma quantidade de origem."); return;
      }
    }
    if (kind === "copy_from" && !copySourceId) {
      toast.error("Selecione a peça/kit de ORIGEM."); return;
    }
    if (kind === "adjust_existing" && (!isValidAdjustValue(adjustValueNum) || adjustConflicts.length > 0)) {
      toast.error("Confira o valor e os itens marcados antes de salvar."); return;
    }
    try {
      const filterValue = kind === "replacement"
        ? JSON.stringify({
            filtros: [], condicoes: [],
            replacementPieceId,
            replacementSourceQtys,
            replacementTargetQty,
            replaceAnyNonZero,
          })
        : JSON.stringify({
            filtros: filterGroup.filtros,
            condicoes: filterGroup.condicoes,
            operation,
            ...(kind === "copy_from" ? { copySourceType, copySourceId } : {}),
            ...(kind === "adjust_existing" ? { adjust: { operation: adjustOp, value: adjustValueNum } } : {}),
          });

      const payload = {
        name: saveName.trim(),
        filter_field: "__multi_v2__",
        filter_value: filterValue,
        items: kind === "replacement" ? [] : selectedItems,
        outside_action: "keep",
        kind,
        base_field: kind === "by_field" ? baseField : null,
      };
      if (editingId) {
        await updateTemplate.mutateAsync({ id: editingId, ...payload });
        toast.success("Automação atualizada");
      } else {
        await saveTemplate.mutateAsync(payload);
        toast.success(t("automation.saved"));
      }
      setSaveName("");
      setShowSaveInput(false);
      setEditingId(null);
    } catch {
      toast.error(t("automation.errorSaving"));
    }
  };

  // Helper: parse replacement payload from template filter_value
  const parseReplacementFromTpl = (tpl: typeof templates[0]) => {
    try {
      const parsed = JSON.parse(tpl.filter_value);
      return {
        replacementPieceId: parsed.replacementPieceId || "",
        replacementSourceQtys: Array.isArray(parsed.replacementSourceQtys) ? parsed.replacementSourceQtys : [],
        replacementTargetQty: Number(parsed.replacementTargetQty) || 0,
        replaceAnyNonZero: !!parsed.replaceAnyNonZero,
      };
    } catch {
      return { replacementPieceId: "", replacementSourceQtys: [], replacementTargetQty: 0, replaceAnyNonZero: false };
    }
  };

  // Helper: parse copy_from payload from template filter_value
  const parseCopyFromTpl = (tpl: typeof templates[0]) => {
    try {
      const parsed = JSON.parse(tpl.filter_value);
      return {
        copySourceType: parsed.copySourceType === "kit" ? ("kit" as const) : ("piece" as const),
        copySourceId: parsed.copySourceId || "",
      };
    } catch {
      return { copySourceType: "piece" as const, copySourceId: "" };
    }
  };

  const parseAdjustFromTpl = (tpl: typeof templates[0]): AdjustConfig => {
    try { return parseAdjustConfig(JSON.parse(tpl.filter_value).adjust); } catch { return parseAdjustConfig(null); }
  };

  // Load template into form (read-only "carregar" — não entra em modo edição)
  const loadTemplate = (tpl: typeof templates[0]) => {
    const tplKind = tpl.kind ?? "fixed";
    if (tplKind === "replacement") {
      const r = parseReplacementFromTpl(tpl);
      setReplacementPieceId(r.replacementPieceId);
      setReplacementSourceQtys(r.replacementSourceQtys);
      setReplacementTargetQty(r.replacementTargetQty);
      setReplaceAnyNonZero(r.replaceAnyNonZero);
      setFilterGroup({ filtros: [createEmptyFilter()], condicoes: [] });
      setSelectedItems([]);
    } else {
      const migrated = migrateTemplate(tpl);
      setFilterGroup({ filtros: migrated.filtros, condicoes: migrated.condicoes });
      setSelectedItems(tpl.items);
      setOperation(migrated.operation);
      if (tplKind === "copy_from") {
        const c = parseCopyFromTpl(tpl);
        setCopySourceType(c.copySourceType);
        setCopySourceId(c.copySourceId);
      }
      if (tplKind === "adjust_existing") {
        const a = parseAdjustFromTpl(tpl);
        setAdjustOp(a.operation);
        setAdjustValue(String(a.value));
      }
    }
    setKind(tplKind);
    setBaseField(tpl.base_field ?? "");
    setEditingId(null);
    setMainTab("new");
    setStep(1);
  };

  // Edit template: load into form AND mark as editing so save updates in place
  const editTemplate = (tpl: typeof templates[0]) => {
    const tplKind = tpl.kind ?? "fixed";
    if (tplKind === "replacement") {
      const r = parseReplacementFromTpl(tpl);
      setReplacementPieceId(r.replacementPieceId);
      setReplacementSourceQtys(r.replacementSourceQtys);
      setReplacementTargetQty(r.replacementTargetQty);
      setReplaceAnyNonZero(r.replaceAnyNonZero);
      setFilterGroup({ filtros: [createEmptyFilter()], condicoes: [] });
      setSelectedItems([]);
    } else {
      const migrated = migrateTemplate(tpl);
      setFilterGroup({ filtros: migrated.filtros, condicoes: migrated.condicoes });
      setSelectedItems(tpl.items);
      setOperation(migrated.operation);
      if (tplKind === "copy_from") {
        const c = parseCopyFromTpl(tpl);
        setCopySourceType(c.copySourceType);
        setCopySourceId(c.copySourceId);
      }
      if (tplKind === "adjust_existing") {
        const a = parseAdjustFromTpl(tpl);
        setAdjustOp(a.operation);
        setAdjustValue(String(a.value));
      }
    }
    setKind(tplKind);
    setBaseField(tpl.base_field ?? "");
    setEditingId(tpl.id);
    setSaveName(tpl.name);
    setShowSaveInput(true);
    setMainTab("new");
    setStep(1);
  };

  // Run group
  // Filter helper that accepts the legacy/multi format used in templates
  const filterStoresFromTemplate = useCallback((srcStores: ClientStore[], filterValue: string, filterField: string): ClientStore[] => {
    let fg: FilterGroup;
    if (filterField === "__multi_v2__") {
      try {
        const parsed = JSON.parse(filterValue);
        fg = { filtros: parsed.filtros || [], condicoes: parsed.condicoes || [] };
      } catch {
        fg = { filtros: [createEmptyFilter()], condicoes: [] };
      }
    } else {
      fg = {
        filtros: [{ id: "x", campo: filterField, operador: "igual" as FilterOperator, valor: filterValue }],
        condicoes: [],
      };
    }
    return filtrarLojas(srcStores, fg);
  }, []);

  // Step 1: open review dialog before running
  const handleRunGroup = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return;
    const items = groupItems
      .filter(gi => gi.group_id === groupId)
      .sort((a, b) => a.display_order - b.display_order);

    const validations = buildValidations({
      groupItems: items,
      templates,
      pieces,
      kits,
      kitPieces,
      stores,
      customFieldLabels,
      numericFieldKeys: numericFields.map(f => f.key),
      filterStores: filterStoresFromTemplate,
    });

    setReviewDialog({ open: true, groupId, groupName: group.name, validations });
  };

  // Step 2: actually execute after user confirms in review dialog
  const executeGroupRun = async () => {
    const { groupId, groupName } = reviewDialog;
    setReviewDialog(prev => ({ ...prev, open: false }));
    setExecuting(true);

    const items = groupItems
      .filter(gi => gi.group_id === groupId && gi.enabled)
      .sort((a, b) => a.display_order - b.display_order);

    const total = items.length;
    const results: GroupRunResult[] = [];
    let count = 0;

    for (const gi of items) {
      count++;
      const tpl = templates.find(t => t.id === gi.template_id);
      const tplName = tpl?.name || "(Automação removida)";
      setExecutionStatus({ 
        step: count, 
        totalSteps: total, 
        label: `Executando: ${tplName}`, 
        details: `Automação ${count} de ${total} do grupo ${groupName}` 
      });

      if (!tpl) {
        results.push({
          templateId: gi.template_id,
          templateName: "(Automação removida)",
          status: "error",
          errorMessage: "A automação foi excluída do banco.",
        });
        continue;
      }
      try {
        const tplKind = tpl.kind ?? "fixed";
        let result: { updated: number };
        if (tplKind === "replacement") {
          let parsed: any = {};
          try { parsed = JSON.parse(tpl.filter_value); } catch {}
          result = await executeReplacementMulti(
            parsed.replacementPieceId || "",
            Array.isArray(parsed.replacementSourceQtys) ? parsed.replacementSourceQtys : [],
            Number(parsed.replacementTargetQty) || 0,
            !!parsed.replaceAnyNonZero,
          );
        } else {
          const migrated = migrateTemplate(tpl);
          const c = tplKind === "copy_from" ? parseCopyFromTpl(tpl) : { copySourceType: "piece" as const, copySourceId: "" };
          result = await executeAutomationMulti(
            { filtros: migrated.filtros, condicoes: migrated.condicoes },
            tpl.items,
            tplKind,
            tpl.base_field ?? null,
            migrated.operation,
            c.copySourceType,
            c.copySourceId,
            tplKind === "adjust_existing" ? parseAdjustFromTpl(tpl) : null,
          );
        }
        results.push({
          templateId: tpl.id,
          templateName: tpl.name,
          status: "success",
          storesUpdated: result.updated,
        });
      } catch (err: any) {
        results.push({
          templateId: tpl.id,
          templateName: tpl.name,
          status: "error",
          errorMessage: err?.message || String(err),
        });
      }
    }

    setExecutionStatus({ step: total, totalSteps: total, label: "Finalizando...", details: "Processando resultados." });
    setExecuting(false);
    setExecutionStatus(null);
    await onComplete();

    const failures = results.filter(r => r.status === "error");
    if (failures.length === 0) {
      const totalUpdated = results.reduce((s, r) => s + (r.storesUpdated || 0), 0);
      toast.success(t("automation.groupExecuted") + ` (${totalUpdated} ${t("automation.stores")})`);
      onOpenChange(false);
    } else {
      // Open detailed error dialog
      setErrorDialog({ open: true, groupName, groupId, results });
    }
  };

  // Recovery: replace a problematic item in a template
  const handleReplaceItem = useCallback(async (templateId: string, itemIndex: number, newItem: AutomationTemplateItem) => {
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl) return;
    const newItems = tpl.items.map((it, i) => i === itemIndex ? newItem : it);
    await updateTemplate.mutateAsync({
      id: tpl.id,
      name: tpl.name,
      filter_field: tpl.filter_field,
      filter_value: tpl.filter_value,
      items: newItems,
      outside_action: tpl.outside_action,
      kind: tpl.kind,
      base_field: tpl.base_field,
    });
    toast.success("Item substituído");
    // Refresh validations in the open review dialog
    setReviewDialog(prev => {
      if (!prev.open) return prev;
      const refreshed = buildValidations({
        groupItems: groupItems.filter(gi => gi.group_id === prev.groupId),
        templates: templates.map(t => t.id === templateId ? { ...t, items: newItems } : t),
        pieces, kits, kitPieces, stores, customFieldLabels,
        numericFieldKeys: numericFields.map(f => f.key),
        filterStores: filterStoresFromTemplate,
      });
      return { ...prev, validations: refreshed };
    });
  }, [templates, updateTemplate, groupItems, pieces, kits, kitPieces, stores, customFieldLabels, numericFields, filterStoresFromTemplate]);

  // Recovery: remove a problematic item from a template
  const handleRemoveItemFromTemplate = useCallback(async (templateId: string, itemIndex: number) => {
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl) return;
    const newItems = tpl.items.filter((_, i) => i !== itemIndex);
    await updateTemplate.mutateAsync({
      id: tpl.id,
      name: tpl.name,
      filter_field: tpl.filter_field,
      filter_value: tpl.filter_value,
      items: newItems,
      outside_action: tpl.outside_action,
      kind: tpl.kind,
      base_field: tpl.base_field,
    });
    toast.success("Item removido da automação");
    setReviewDialog(prev => {
      if (!prev.open) return prev;
      const refreshed = buildValidations({
        groupItems: groupItems.filter(gi => gi.group_id === prev.groupId),
        templates: templates.map(t => t.id === templateId ? { ...t, items: newItems } : t),
        pieces, kits, kitPieces, stores, customFieldLabels,
        numericFieldKeys: numericFields.map(f => f.key),
        filterStores: filterStoresFromTemplate,
      });
      return { ...prev, validations: refreshed };
    });
  }, [templates, updateTemplate, groupItems, pieces, kits, kitPieces, stores, customFieldLabels, numericFields, filterStoresFromTemplate]);

  // Recovery: toggle group item enabled
  const handleToggleGroupItemFromReview = useCallback(async (groupItemId: string, enabled: boolean) => {
    await toggleGroupItem.mutateAsync({ id: groupItemId, enabled });
    setReviewDialog(prev => {
      if (!prev.open) return prev;
      return {
        ...prev,
        validations: prev.validations.map(v => v.groupItemId === groupItemId ? { ...v, enabled } : v),
      };
    });
  }, [toggleGroupItem]);

  // Recovery: edit template (close review and load it in form)
  const handleEditTemplateFromReview = useCallback((templateId: string) => {
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl) return;
    setReviewDialog(prev => ({ ...prev, open: false }));
    editTemplate(tpl);
  }, [templates]); // editTemplate is declared above; safe due to component scope


  const getFieldLabel = (key: string) => allFilterFields.find(f => f.key === key)?.label || key;
  const getNumericFieldLabel = (key: string) => numericFields.find(f => f.key === key)?.label || key;

  const hasValidFilters = filterGroup.filtros.some(f => f.campo && f.valor);
  // Filtros vazios aplicam a TODAS as lojas em ambos os modos (fixed e by_field).
  const canProceed =
    kind === "replacement"
      ? !!replacementPieceId && (replaceAnyNonZero || replacementSourceQtys.length > 0)
      : kind === "copy_from"
        ? selectedItems.length > 0 && !!copySourceId
        : kind === "adjust_existing"
          ? selectedItems.length > 0 && isValidAdjustValue(adjustValueNum) && adjustConflicts.length === 0
          : selectedItems.length > 0 && (kind === "fixed" || !!baseField);
  const applyingToAll = !hasValidFilters;

  // Stores within filter that have a valid numeric value in baseField
  const matchingStoresWithValue = useMemo(() => {
    if (kind !== "by_field" || !baseField) return matchingStores.length;
    return matchingStores.filter(s => {
      const v = Number((s as any)[baseField]);
      return Number.isFinite(v) && v > 0;
    }).length;
  }, [matchingStores, kind, baseField]);

  // Template display helper
  const getTemplateFilterSummary = (tpl: typeof templates[0]): string => {
    if ((tpl.kind ?? "fixed") === "replacement") {
      const r = parseReplacementFromTpl(tpl);
      const piece = pieces.find(p => p.id === r.replacementPieceId);
      const pieceLabel = piece ? `Peça ${piece.code}` : "Peça ?";
      const src = r.replaceAnyNonZero
        ? "qualquer valor ≠ 0"
        : `qty=${r.replacementSourceQtys.join(",")}`;
      return `${pieceLabel}: ${src} → ${r.replacementTargetQty}`;
    }
    if ((tpl.kind ?? "fixed") === "adjust_existing") {
      const a = parseAdjustFromTpl(tpl);
      return `Ajustar existentes · ${opMeta(a.operation).symbol}${String(a.value).replace(".", ",")} · ${tpl.items.length} ${tpl.items.length === 1 ? "item" : "itens"}`;
    }
    let base: string;
    if (tpl.filter_field === "__multi_v2__") {
      try {
        const parsed = JSON.parse(tpl.filter_value);
        const filtros = parsed.filtros || [];
        const condicoes = parsed.condicoes || [];
        base = filtros.map((f: AutomationFilter, i: number) => {
          const label = getFieldLabel(f.campo);
          const op = OPERATOR_LABELS[f.operador] || f.operador;
          const prefix = i > 0 ? ` ${condicoes[i - 1] || "E"} ` : "";
          return `${prefix}${label} ${op} "${f.valor}"`;
        }).join("");
      } catch {
        base = "Filtro inválido";
      }
    } else {
      base = `${getFieldLabel(tpl.filter_field)} = ${tpl.filter_value}`;
    }
    if ((tpl.kind ?? "fixed") === "by_field" && tpl.base_field) {
      const op = migrateTemplate(tpl).operation;
      const m = opMeta(op);
      base += ` · ${m.verb} ${getNumericFieldLabel(tpl.base_field)} (${m.hint})`;
    }
    return base;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent 
        className="flex h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:h-[90dvh] sm:max-h-[90dvh] sm:max-w-4xl"
        onInteractOutside={(e) => {
          if (overwriteDialog.open) e.preventDefault();
        }}
      >
        {executing && executionStatus && (
          <div className="absolute inset-0 z-[100] bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-full max-w-md space-y-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  {executionStatus.label}
                </h3>
                {executionStatus.details && (
                  <p className="text-sm text-muted-foreground">{executionStatus.details}</p>
                )}
              </div>
              
              <div className="space-y-1">
                <Progress value={(executionStatus.step / executionStatus.totalSteps) * 100} className="h-2" />
                <div className="flex justify-between text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                  <span>Etapa {executionStatus.step} de {executionStatus.totalSteps}</span>
                  <span>{Math.round((executionStatus.step / executionStatus.totalSteps) * 100)}%</span>
                </div>
              </div>
            </div>
          </div>
        )}
        <DialogHeader className="shrink-0 border-b bg-background px-6 pb-4 pt-6">
          <DialogTitle>{t("automation.title")}</DialogTitle>
          <DialogDescription>
            {step === 1 && mainTab === "new" && t("automation.step1Desc")}
            {step === 2 && t("automation.step2Desc")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-auto px-6 py-4 [scrollbar-gutter:stable]">
          <div className="min-w-[720px] sm:min-w-0">

        {/* ──── CONFERÊNCIA DE LOJAS (modo lista de lojas) ──── */}
        {step === 1 && slReview && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Conferência dos nomes colados ({slMatches.length})
              </h3>
              <Button size="sm" variant="ghost" className="text-xs" onClick={() => setSlReview(false)}>
                Voltar
              </Button>
            </div>
            {slConflicts.size > 0 && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                Há linhas diferentes apontando para a mesma loja. Ajuste antes de continuar.
              </div>
            )}
            {slUnresolved > 0 && (
              <div className="rounded-md border border-amber-400/50 bg-amber-50 dark:bg-amber-950/20 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                {slUnresolved} nome(s) ainda sem correspondência definida.
              </div>
            )}
            <div className="max-h-[420px] overflow-y-auto border rounded divide-y">
              {slMatches.map((m, i) => {
                const chosen = slChoices[i];
                const chosenStore = chosen && chosen !== "__ignore__" ? stores.find(s => s.id === chosen) : null;
                const conflict = !!chosen && chosen !== "__ignore__" && slConflicts.has(chosen);
                const needsAttention = !chosen || conflict;
                return (
                  <div
                    key={`${m.line}-${i}`}
                    className={`p-2.5 space-y-1.5 ${needsAttention ? "bg-amber-50/70 dark:bg-amber-950/20" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">{m.line}</span>
                      {m.auto && chosen && chosen !== "__ignore__" && !conflict && (
                        <Badge variant="outline" className="text-[10px] shrink-0">automático</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Popover
                        open={slOpenPicker === i}
                        onOpenChange={o => setSlOpenPicker(o ? i : null)}
                      >
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="flex-1 justify-start h-8 text-xs font-normal">
                            <span className="truncate">
                              {chosen === "__ignore__"
                                ? "Ignorar esta linha"
                                : chosenStore
                                  ? slStoreLabel(chosenStore)
                                  : "Escolher loja…"}
                            </span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-[min(460px,90vw)] p-0"
                          align="start"
                          onWheel={e => e.stopPropagation()}
                          onTouchMove={e => e.stopPropagation()}
                        >
                          <Command filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
                            <CommandInput placeholder="Buscar loja..." className="h-9" />
                            <CommandList
                              className="max-h-[300px] overflow-y-auto [overscroll-behavior:contain]"
                              onWheel={e => e.stopPropagation()}
                              onTouchMove={e => e.stopPropagation()}
                            >
                              <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="ignorar esta linha"
                                  onSelect={() => {
                                    setSlChoices(prev => ({ ...prev, [i]: "__ignore__" }));
                                    setSlOpenPicker(null);
                                  }}
                                >
                                  <span className="text-xs">🚫 Ignorar esta linha</span>
                                </CommandItem>
                                {stores.map(s => (
                                  <CommandItem
                                    key={s.id}
                                    value={`${s.name} ${(s as any).nickname ?? ""} ${slFieldsText(s)}`}
                                    onSelect={() => {
                                      setSlChoices(prev => ({ ...prev, [i]: s.id }));
                                      setSlOpenPicker(null);
                                    }}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs truncate">{s.name}</p>
                                      {slFieldsText(s) && (
                                        <p className="text-[11px] text-muted-foreground truncate">{slFieldsText(s)}</p>
                                      )}
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {conflict && (
                        <span className="text-[11px] text-destructive shrink-0">duplicada</span>
                      )}
                    </div>
                    {!m.auto && m.candidates.length > 0 && (
                      <div className="flex flex-col gap-1">
                        {m.candidates.slice(0, 4).map(c => (
                          <button
                            key={c.store.id}
                            type="button"
                            onClick={() => setSlChoices(prev => ({ ...prev, [i]: c.store.id }))}
                            className="text-left text-[11px] px-2 py-1 rounded-md border hover:border-primary hover:text-primary"
                          >
                            {slStoreLabel(c.store)}
                          </button>
                        ))}
                      </div>
                    )}
                    {!m.auto && m.candidates.length === 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        Nenhum candidato encontrado — escolha manualmente ou ignore.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <Button
              className="w-full"
              disabled={slUnresolved > 0 || slConflicts.size > 0}
              onClick={buildStoreListPreview}
            >
              <Eye className="w-4 h-4 mr-1" /> Continuar para preview
            </Button>
          </div>
        )}

        {step === 1 && !slReview && (
          <Tabs value={mainTab} onValueChange={setMainTab}>
            <TabsList className="w-full">
              <TabsTrigger value="new" className="flex-1 gap-1 text-xs">
                <Plus className="w-3 h-3" /> {t("automation.newAutomation")}
              </TabsTrigger>
              <TabsTrigger value="saved" className="flex-1 gap-1 text-xs">
                <FolderOpen className="w-3 h-3" /> {t("automation.savedTemplates")}
              </TabsTrigger>
              <TabsTrigger value="groups" className="flex-1 gap-1 text-xs">
                <Layers className="w-3 h-3" /> {t("automation.groups")}
              </TabsTrigger>
            </TabsList>

            {/* ──── TAB: Nova automação ──── */}
            <TabsContent value="new" className="space-y-4 mt-3">
              {editingId && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-primary/40 bg-primary/5">
                  <div className="flex items-center gap-2 text-xs">
                    <Pencil className="w-3.5 h-3.5 text-primary" />
                    <span>
                      Editando automação salva: <span className="font-semibold">{saveName || "—"}</span>
                    </span>
                  </div>
                  <Button
                    size="sm" variant="ghost" className="h-7 text-xs"
                    onClick={() => {
                      setEditingId(null);
                      setSaveName("");
                      setShowSaveInput(false);
                      setFilterGroup({ filtros: [createEmptyFilter()], condicoes: [] });
                      setSelectedItems([]);
                      setKind("fixed");
                      setBaseField("");
                      setCopySourceId("");
                      setCopySourceType("piece");
                    }}
                  >
                    Cancelar edição
                  </Button>
                </div>
              )}
              {/* ── Tipo de automação ── */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">Tipo de automação</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setKind("fixed")}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      kind === "fixed"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-medium">Quantidade fixa</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Cada item recebe uma quantidade definida por você
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("by_field")}
                    disabled={numericFields.length === 0}
                    className={`text-left p-3 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                      kind === "by_field"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                    title={numericFields.length === 0 ? "Nenhum campo numérico disponível" : undefined}
                  >
                    <p className="text-sm font-medium">Calcular por campo da loja</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Quantidade calculada a partir de um campo numérico da loja
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("replacement")}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      kind === "replacement"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-medium">Substituição</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Substituir valores existentes
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("copy_from")}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      kind === "copy_from"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-medium">Copiar de outra peça/kit</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Copia, loja a loja, o valor de uma coluna de origem
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("store_list")}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      kind === "store_list"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-medium">Aplicar por lista de lojas</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Cole os nomes das lojas e aplique só nelas
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind("adjust_existing")}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      kind === "adjust_existing"
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-medium">Ajustar quantidades existentes</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Multiplica, divide, soma ou subtrai a quantidade que cada loja já tem nos itens marcados
                    </p>
                  </button>
                </div>
              </div>

              {/* ── Configuração do modo "Aplicar por lista de lojas" ── */}
              {kind === "store_list" && (
                <div className="space-y-3 p-3 border rounded-lg bg-muted/20">
                  <div>
                    <Label className="text-sm font-semibold mb-1 block">Peça ou kit de destino</Label>
                    <Popover open={slTargetOpen} onOpenChange={setSlTargetOpen}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between h-9 text-xs font-normal">
                          {slTargetLabel || "Selecionar peça ou kit…"}
                          <Copy className="w-3.5 h-3.5 opacity-60" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-[min(420px,90vw)] p-0"
                        align="start"
                        onWheel={e => e.stopPropagation()}
                        onTouchMove={e => e.stopPropagation()}
                      >
                        <Command filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
                          <CommandInput placeholder="Buscar por código ou nome..." className="h-9" />
                          <CommandList
                            className="max-h-[300px] overflow-y-auto [overscroll-behavior:contain]"
                            onWheel={e => e.stopPropagation()}
                            onTouchMove={e => e.stopPropagation()}
                          >
                            <CommandEmpty>Nenhum item encontrado.</CommandEmpty>
                            <CommandGroup>
                              {copySourceOptions.map(opt => (
                                <CommandItem
                                  key={`sl-${opt.type}-${opt.id}`}
                                  value={`${opt.code} ${opt.name} ${opt.type === "kit" ? "kit" : "peça"}`}
                                  onSelect={() => {
                                    setSlTargetType(opt.type);
                                    setSlTargetId(opt.id);
                                    setSlTargetOpen(false);
                                  }}
                                  className="gap-2"
                                >
                                  <Badge variant="outline" className="text-[10px]">
                                    {opt.type === "kit" ? "Kit" : t("automation.piece")}
                                  </Badge>
                                  <span className="font-mono text-xs">{opt.code}</span>
                                  <span className="truncate text-xs">{opt.name}</span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {slTargetType === "kit" && slTargetId && (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Kit: cada componente recebe quantidade × quantidade do componente no kit.
                      </p>
                    )}
                  </div>

                  <div>
                    <Label className="text-sm font-semibold mb-1 block">Quantidade</Label>
                    <Input
                      type="number"
                      min={1}
                      value={slQty}
                      onChange={e => setSlQty(Math.max(1, Number(e.target.value) || 1))}
                      className="h-9 w-32 text-xs"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold mb-1 block">
                      Cole os nomes das lojas (um por linha)
                    </Label>
                    <textarea
                      value={slText}
                      onChange={e => setSlText(e.target.value)}
                      rows={6}
                      placeholder={"Shopping Iguatemi\nLoja Centro\n..."}
                      className="w-full rounded-md border bg-background p-2 text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {slLines.length} nome(s) detectado(s) — de {stores.length} lojas da campanha.
                    </p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold mb-1 block">
                      Campos a exibir ao escolher a loja
                    </Label>
                    <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto">
                      {slDisplayOptions.map(opt => {
                        const active = slDisplayFields.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setSlDisplayFields(prev =>
                              prev.includes(opt.key) ? prev.filter(k => k !== opt.key) : [...prev, opt.key]
                            )}
                            className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                              active
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground hover:border-primary/50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Ajuda a distinguir lojas de mesmo nome. Não afeta o cálculo.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Demais lojas (fora da lista)</Label>
                      <RadioGroup value={slOthers} onValueChange={v => setSlOthers(v as any)} className="gap-1">
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="empty" id="sl-others-empty" />
                          <Label htmlFor="sl-others-empty" className="text-xs font-normal">Esvaziar (deixar em branco)</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="keep" id="sl-others-keep" />
                          <Label htmlFor="sl-others-keep" className="text-xs font-normal">Não mexer</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Nas lojas da lista, se já houver valor</Label>
                      <RadioGroup value={slStrategy} onValueChange={v => setSlStrategy(v as any)} className="gap-1">
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="replace" id="sl-st-replace" />
                          <Label htmlFor="sl-st-replace" className="text-xs font-normal">Substituir</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="keep" id="sl-st-keep" />
                          <Label htmlFor="sl-st-keep" className="text-xs font-normal">Manter</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="sum" id="sl-st-sum" />
                          <Label htmlFor="sl-st-sum" className="text-xs font-normal">Somar</Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>
                </div>
              )}


              {/* ── Origem (apenas no modo copy_from) ── */}
              {kind === "copy_from" && (
                <div className="p-3 border rounded-lg bg-muted/20 space-y-1">
                  <Label className="text-sm font-semibold block">Origem (coluna de onde copiar)</Label>
                  <Popover open={copySourceOpen} onOpenChange={setCopySourceOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-between h-9 text-xs font-normal">
                        {copySourceLabel || "Selecionar peça ou kit de origem…"}
                        <Copy className="w-3.5 h-3.5 opacity-60" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[min(420px,90vw)] p-0"
                      align="start"
                      onWheel={e => e.stopPropagation()}
                      onTouchMove={e => e.stopPropagation()}
                    >
                      <Command filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
                        <CommandInput placeholder="Buscar por código ou nome..." className="h-9" />
                        <CommandList
                          className="max-h-[300px] overflow-y-auto [overscroll-behavior:contain]"
                          onWheel={e => e.stopPropagation()}
                          onTouchMove={e => e.stopPropagation()}
                        >
                          <CommandEmpty>Nenhum item encontrado.</CommandEmpty>
                          <CommandGroup>
                            {copySourceOptions.map(opt => (
                              <CommandItem
                                key={`${opt.type}-${opt.id}`}
                                value={`${opt.code} ${opt.name} ${opt.type === "kit" ? "kit" : "peça"}`}
                                onSelect={() => {
                                  setCopySourceType(opt.type);
                                  setCopySourceId(opt.id);
                                  setCopySourceOpen(false);
                                }}
                                className="gap-2"
                              >
                                <Badge variant="outline" className="text-[10px]">
                                  {opt.type === "kit" ? "Kit" : t("automation.piece")}
                                </Badge>
                                <span className="font-mono text-xs">{opt.code}</span>
                                <span className="truncate text-xs">{opt.name}</span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <p className="text-[11px] text-muted-foreground">
                    O valor de cada loja nessa coluna será copiado para as peças/kits selecionados abaixo (destino).
                    Em kits, a quantidade do kit = menor múltiplo completo entre os componentes.
                  </p>
                </div>
              )}

              {/* ── Substituição UI (apenas no modo replacement) ── */}
              {kind === "replacement" && (
                <div className="space-y-3 p-3 border rounded-lg bg-muted/20">
                  <div>
                    <Label className="text-sm font-semibold mb-1 block">Peça</Label>
                    <Input
                      placeholder="Buscar por código ou nome..."
                      value={replacementPieceSearch}
                      onChange={e => setReplacementPieceSearch(e.target.value)}
                      className="mb-1 h-8 text-xs"
                    />
                    <div className="border rounded-md max-h-40 overflow-y-auto bg-background">
                      {(() => {
                        const q = replacementPieceSearch.toLowerCase().trim();
                        const filtered = pieces.filter(p => {
                          if (!q) return true;
                          return String(p.code).includes(q) || p.name.toLowerCase().includes(q);
                        });
                        if (filtered.length === 0) {
                          return <p className="text-xs text-muted-foreground p-2">Nenhuma peça encontrada</p>;
                        }
                        return filtered.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            className={`w-full text-left px-3 py-1.5 text-xs hover:bg-accent flex items-center gap-2 border-b last:border-b-0 ${
                              p.id === replacementPieceId ? "bg-primary/10 font-semibold" : ""
                            }`}
                            onClick={() => {
                              setReplacementPieceId(p.id);
                              setReplacementSourceQtys([]);
                            }}
                          >
                            <span className="font-mono">{p.code}</span>
                            <span className="truncate">{p.name}</span>
                          </button>
                        ));
                      })()}
                    </div>
                  </div>

                  {replacementPieceId && (
                    <>
                      <div>
                        <Label className="text-sm font-semibold mb-1 block">Quantidades existentes nas lojas</Label>
                        {replacementQtyDistribution.length === 0 ? (
                          <p className="text-xs text-muted-foreground">Nenhuma loja tem essa peça preenchida.</p>
                        ) : (
                          <div className="space-y-1">
                            {replacementQtyDistribution.map(({ qty, count }) => {
                              const checked = replacementSourceQtys.includes(qty);
                              return (
                                <label
                                  key={qty}
                                  className={`flex items-center gap-2 px-2 py-1 rounded border cursor-pointer text-xs ${
                                    replaceAnyNonZero ? "opacity-50 cursor-not-allowed" : "hover:bg-accent"
                                  } ${checked && !replaceAnyNonZero ? "border-primary bg-primary/5" : "border-border"}`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={replaceAnyNonZero}
                                    checked={checked}
                                    onChange={() => {
                                      setReplacementSourceQtys(prev =>
                                        prev.includes(qty) ? prev.filter(q => q !== qty) : [...prev, qty]
                                      );
                                    }}
                                  />
                                  <span className="font-semibold">Quantidade de itens: {qty}</span>
                                  <span className="text-muted-foreground">— em {count} loja(s)</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 my-1">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-[10px] text-muted-foreground tracking-wider">OU</span>
                        <div className="flex-1 h-px bg-border" />
                      </div>

                      <label className="flex items-start gap-2 px-2 py-1.5 rounded border border-border hover:bg-accent cursor-pointer">
                        <input
                          type="checkbox"
                          checked={replaceAnyNonZero}
                          onChange={e => setReplaceAnyNonZero(e.target.checked)}
                          className="mt-0.5"
                        />
                        <div>
                          <p className="text-xs font-medium">Qualquer valor diferente de 0</p>
                          <p className="text-[10px] text-muted-foreground">
                            Substitui independente da quantidade atual
                          </p>
                        </div>
                      </label>

                      <div>
                        <Label className="text-sm font-semibold mb-1 block">Substituir por</Label>
                        <Input
                          type="number"
                          min={0}
                          value={replacementTargetQty}
                          onChange={e => setReplacementTargetQty(parseInt(e.target.value) || 0)}
                          className="h-9 text-sm w-32"
                        />
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Use 0 para apagar (remover a peça da loja).
                        </p>
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 bg-primary/5 border border-primary/20 rounded-lg">
                        <span className="text-lg font-bold text-primary">{replacementAffectedStores.length}</span>
                        <span className="text-xs text-muted-foreground">loja(s) serão atualizadas</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── Campo base (apenas no modo by_field) ── */}
              {kind === "by_field" && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Campo base (numérico)</Label>
                  <Select value={baseField} onValueChange={setBaseField}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Selecione o campo numérico..." />
                    </SelectTrigger>
                    <SelectContent>
                      {numericFields.map(f => (
                        <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Lojas sem valor neste campo serão ignoradas pela automação.
                  </p>

                  {/* ── Operação (Multiplicar / Dividir) ── */}
                  <Label className="text-sm font-semibold mt-3 mb-2 block">Operação</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FIELD_OPERATIONS.map(o => (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => setOperation(o.key)}
                        className={`text-left p-2.5 rounded-lg border transition-all ${
                          operation === o.key
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-background hover:border-primary/40"
                        }`}
                      >
                        <p className="text-sm font-medium">{o.label}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{o.hint}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Multi-filter + Items selection (hidden in replacement/store_list modes) */}
              {kind !== "replacement" && kind !== "store_list" && (
              <>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Filtros de Lojas</Label>
                <p className="text-[11px] text-muted-foreground mb-2">
                  💡 Deixe os filtros de lojas vazios para aplicar a <span className="font-semibold text-foreground">todas as lojas</span>{kind === "by_field" ? " que tiverem valor no campo base" : ""}.
                </p>

                {filterGroup.filtros.map((filtro, index) => {
                  const fieldValues = getFieldValues(filtro.campo);
                  return (
                    <div key={filtro.id} className="flex flex-col">
                      {/* Condition operator between filters */}
                      {index > 0 && (
                        <div className="flex items-center gap-2 my-2">
                          <div className="flex-1 h-px bg-border" />
                          <div className="flex gap-1">
                            <button
                              type="button"
                              className={`px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wider border transition-all ${
                                filterGroup.condicoes[index - 1] === "E"
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-primary"
                              }`}
                              onClick={() => updateCondition(index - 1, "E")}
                            >
                              E
                            </button>
                            <button
                              type="button"
                              className={`px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wider border transition-all ${
                                filterGroup.condicoes[index - 1] === "OU"
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-primary"
                              }`}
                              onClick={() => updateCondition(index - 1, "OU")}
                            >
                              OU
                            </button>
                          </div>
                          <div className="flex-1 h-px bg-border" />
                        </div>
                      )}

                      {/* Filter card */}
                      <div className="flex items-start gap-2 p-3 bg-muted/30 border rounded-lg">
                        <div className="flex-1 space-y-2">
                          {/* Campo */}
                          <Select value={filtro.campo} onValueChange={(v) => updateFilter(index, { campo: v, valor: "" })}>
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="Selecione o campo..." />
                            </SelectTrigger>
                            <SelectContent>
                              {allFilterFields.map(f => (
                                <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          {/* Operador */}
                          <Select
                            value={filtro.operador}
                            onValueChange={(v) => updateFilter(index, { operador: v as FilterOperator })}
                            disabled={!filtro.campo}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.entries(OPERATOR_LABELS) as [FilterOperator, string][]).map(([k, label]) => (
                                <SelectItem key={k} value={k}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          {/* Valor */}
                          {filtro.campo && (
                            fieldValues.length > 0 ? (
                              <Select value={filtro.valor} onValueChange={(v) => updateFilter(index, { valor: v })}>
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Selecione o valor..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {fieldValues.map(v => (
                                    <SelectItem key={v} value={v}>{v}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <p className="text-xs text-muted-foreground">{t("automation.noValues")}</p>
                            )
                          )}
                        </div>

                        {/* Remove button */}
                        {filterGroup.filtros.length > 1 && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeFilter(index)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Add filter button */}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2 text-xs border-dashed"
                  onClick={addFilter}
                >
                  <Plus className="w-3 h-3 mr-1" /> Adicionar filtro
                </Button>

                {/* Matching stores counter */}
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg mt-2">
                  <span className="text-lg font-bold text-primary">{matchingStores.length}</span>
                  <span className="text-xs text-muted-foreground">
                    {applyingToAll
                      ? `de ${stores.length} lojas (sem filtros — aplicará a todas)`
                      : `de ${stores.length} lojas correspondem a estes filtros`}
                  </span>
                  {hasValidFilters && matchingStores.length === 0 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 ml-2">
                      ⚠ Nenhuma loja encontrada
                    </span>
                  )}
                  {kind === "by_field" && baseField && matchingStores.length > 0 && (
                    <span className="text-[11px] text-muted-foreground ml-auto">
                      <span className="font-semibold text-foreground">{matchingStoresWithValue}</span> com valor em {getNumericFieldLabel(baseField)}
                    </span>
                  )}
                </div>
              </div>

              {/* Items selection */}
              {kind === "adjust_existing" ? (
                <AdjustExistingPanel
                  pieces={pieces}
                  kits={kits}
                  selected={selectedItems}
                  onSelectedChange={items => setSelectedItems(items.map(i => ({ ...i, quantity: 1 })))}
                  operation={adjustOp}
                  onOperationChange={setAdjustOp}
                  value={adjustValue}
                  onValueChange={setAdjustValue}
                  conflicts={adjustConflicts}
                />
              ) : (
              <div>
                <Label className="text-sm font-medium">{t("automation.selectItems")}</Label>
                {kind === "by_field" && baseField && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Quantidade por loja = <span className="font-semibold text-foreground">{getNumericFieldLabel(baseField)}</span> {opMeta(operation).symbol} fator do item (abaixo){operation === "divide" ? " — arredondado p/ cima" : ""}{operation === "subtract" ? " — resultado ≤ 0 não aplica" : ""}; lojas sem valor no campo são ignoradas
                  </p>
                )}
                {kind === "fixed" && pieceLocations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 mt-2 p-2 bg-muted/40 rounded-md">
                    <Select value={bulkLoc} onValueChange={setBulkLoc}>
                      <SelectTrigger className="flex-1 min-w-[180px] h-8 text-xs">
                        <SelectValue placeholder="Adicionar por Localização na Loja…" />
                      </SelectTrigger>
                      <SelectContent>
                        {pieceLocations.map(loc => (
                          <SelectItem key={loc} value={loc} className="text-xs">{loc}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min={1}
                      value={bulkQty}
                      onChange={e => setBulkQty(parseInt(e.target.value) || 1)}
                      className="w-20 h-8 text-xs"
                      title="Quantidade por loja"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!bulkLoc}
                      onClick={addAllByLocation}
                      className="h-8 gap-1 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar todas
                    </Button>
                  </div>
                )}
                {kind === "fixed" && pieceLocations.length > 0 && (
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Adiciona todas as peças dessa localização à lista abaixo. A quantidade é aplicada em cada loja do filtro.
                  </p>
                )}
                <div className="relative mt-1">
                  <Input
                    placeholder={t("automation.searchByCode")}
                    value={itemSearch}
                    onChange={e => setItemSearch(e.target.value)}
                    className="mb-1"
                  />
                  <div className="border rounded-md max-h-40 overflow-y-auto">
                    {availableItems.length === 0 ? (
                      <p className="text-xs text-muted-foreground p-2">{t("automation.noItemsAvailable")}</p>
                    ) : (
                      availableItems.map(item => (
                        <button
                          key={`${item.type}-${item.id}`}
                          className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent flex items-center gap-2 border-b last:border-b-0"
                          onClick={() => addItem(item)}
                        >
                          <Plus className="w-3 h-3 text-muted-foreground" />
                          <Badge variant="outline" className="text-[10px]">
                            {item.type === "kit" ? "Kit" : t("automation.piece")}
                          </Badge>
                          <span className="font-mono text-xs">{item.code}</span>
                          <span className="truncate">{item.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {selectedItems.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {selectedItems.map((item, idx) => (
                      <div key={`${item.type}-${item.id}`} className="flex items-center gap-2 bg-muted/50 rounded px-2 py-1">
                        <Badge variant="outline" className="text-[10px]">
                          {item.type === "kit" ? "Kit" : t("automation.piece")}
                        </Badge>
                        <span className="font-mono text-xs">{item.code}</span>
                        <span className="text-sm truncate flex-1">{item.name}</span>
                        {kind === "by_field" && (
                          <span className="text-xs text-muted-foreground font-semibold">{opMeta(operation).symbol}</span>
                        )}
                        {kind === "copy_from" && (
                          <span className="text-[10px] text-muted-foreground">= valor da origem</span>
                        )}
                        <Input
                          type="number" min={1} value={item.quantity}
                          disabled={kind === "copy_from"}
                          onChange={e => updateItemQty(idx, parseInt(e.target.value) || 1)}
                          className="w-20 h-7 text-xs"
                          title={kind === "by_field" ? opMeta(operation).factorTitle : "Quantidade"}
                        />
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeItem(idx)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )}
              </>
              )}
              {/* Action buttons */}
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={
                    kind === "store_list"
                      ? (!slTargetId || slLines.length === 0)
                      : (!canProceed || (kind !== "replacement" && selectedItems.length === 0))
                  }
                  onClick={kind === "store_list" ? openStoreListReview : handlePreviewClick}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  {kind === "replacement"
                    ? "Aplicar substituição"
                    : kind === "store_list"
                      ? "Conferir lojas"
                      : t("automation.preview")}
                </Button>
                {kind !== "store_list" && canProceed && (kind === "replacement" || selectedItems.length > 0) && (
                  <>
                    {!showSaveInput ? (
                      <Button variant="outline" size="icon" onClick={() => setShowSaveInput(true)} title={editingId ? "Atualizar automação" : t("automation.saveTemplate")}>
                        {editingId ? <Pencil className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                      </Button>
                    ) : (
                      <div className="flex gap-1 items-center">
                        <Input
                          placeholder={t("automation.templateNamePlaceholder")}
                          value={saveName}
                          onChange={e => setSaveName(e.target.value)}
                          className="w-40 h-9 text-xs"
                          onKeyDown={e => e.key === "Enter" && handleSaveTemplate()}
                        />
                        <Button size="sm" onClick={handleSaveTemplate} disabled={!saveName.trim()} title={editingId ? "Atualizar" : "Salvar"}>
                          <Check className="w-3 h-3" />
                          {editingId && <span className="ml-1 text-xs">Atualizar</span>}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </TabsContent>

            {/* ──── TAB: Automações salvas ──── */}
            <TabsContent value="saved" className="space-y-2 mt-3">
              <div className="flex justify-end">
                <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => setImportDialog({ open: true, mode: "templates" })}>
                  <Copy className="w-3.5 h-3.5" /> Importar de outra campanha
                </Button>
              </div>
              {templates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">{t("automation.noSavedTemplates")}</p>
              ) : (
                templates.map(tpl => (
                  <div key={tpl.id} className="border rounded-lg p-3 flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{tpl.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {getTemplateFilterSummary(tpl)}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(() => {
                          const tplOp = (tpl.kind ?? "fixed") === "by_field" ? migrateTemplate(tpl).operation : "multiply";
                          const sym = (tpl.kind ?? "fixed") === "by_field" ? `f${opMeta(tplOp).symbol}` : "×";
                          return tpl.items.map(it => (
                            <Badge key={`${it.type}-${it.id}`} variant="secondary" className="text-[10px]">
                              {it.type === "kit" ? "Kit" : ""} {it.code} {sym} {it.quantity}
                            </Badge>
                          ));
                        })()}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => loadTemplate(tpl)}>
                        {t("automation.load")}
                      </Button>
                      <Button
                        size="icon" variant="ghost" className="h-7 w-7"
                        title="Editar automação"
                        onClick={() => editTemplate(tpl)}
                      >
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon" variant="ghost" className="h-7 w-7 text-destructive"
                        title="Excluir automação"
                        onClick={async () => {
                          await deleteTemplate.mutateAsync(tpl.id);
                          toast.success(t("automation.deleted"));
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>

            {/* ──── TAB: Grupos ──── */}
            <TabsContent value="groups" className="space-y-3 mt-3">
              <div className="flex justify-end">
                <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => setImportDialog({ open: true, mode: "groups" })}>
                  <Copy className="w-3.5 h-3.5" /> Importar grupo de outra campanha
                </Button>
              </div>
              {/* Create new group */}
              <div className="flex gap-2">
                <Input
                  placeholder={t("automation.groupNamePlaceholder")}
                  value={newGroupName}
                  onChange={e => setNewGroupName(e.target.value)}
                  className="text-sm"
                  onKeyDown={e => {
                    if (e.key === "Enter" && newGroupName.trim()) {
                      saveGroup.mutateAsync(newGroupName.trim()).then(() => {
                        toast.success(t("automation.groupSaved"));
                        setNewGroupName("");
                      });
                    }
                  }}
                />
                <Button
                  size="sm"
                  disabled={!newGroupName.trim()}
                  onClick={() => {
                    saveGroup.mutateAsync(newGroupName.trim()).then(() => {
                      toast.success(t("automation.groupSaved"));
                      setNewGroupName("");
                    });
                  }}
                >
                  <Plus className="w-3 h-3 mr-1" /> {t("automation.newGroup")}
                </Button>
              </div>

              {groups.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">{t("automation.noGroups")}</p>
              ) : (
                groups.map(group => {
                  const gItems = groupItems.filter(gi => gi.group_id === group.id);
                  const enabledCount = gItems.filter(gi => gi.enabled).length;

                  return (
                    <div key={group.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{group.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {t("automation.templateCount", { count: gItems.length })} ({enabledCount} {t("automation.enabled").toLowerCase()})
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm" variant="default" className="text-xs h-7 gap-1"
                            disabled={enabledCount === 0 || executing}
                            onClick={() => handleRunGroup(group.id)}
                          >
                            <Play className="w-3 h-3" /> {t("automation.runGroup")}
                          </Button>
                          <Button
                            size="icon" variant="ghost" className="h-7 w-7 text-destructive"
                            onClick={async () => {
                              await deleteGroup.mutateAsync(group.id);
                              toast.success(t("automation.groupDeleted"));
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Items in group */}
                      {gItems.length > 0 && (
                        <div className="space-y-1">
                          {gItems.map(gi => {
                            const tpl = templates.find(t => t.id === gi.template_id);
                            if (!tpl) return null;
                            return (
                              <div key={gi.id} className="flex items-center gap-2 bg-muted/30 rounded px-2 py-1.5 text-sm">
                                <Switch
                                  checked={gi.enabled}
                                  onCheckedChange={async (checked) => {
                                    await toggleGroupItem.mutateAsync({ id: gi.id, enabled: checked });
                                  }}
                                />
                                <span className={`flex-1 truncate ${!gi.enabled ? "opacity-50 line-through" : ""}`}>
                                  {tpl.name}
                                </span>
                                <Badge variant="outline" className="text-[10px]">
                                  {getTemplateFilterSummary(tpl)}
                                </Badge>
                                <Button
                                  size="icon" variant="ghost" className="h-6 w-6"
                                  onClick={async () => {
                                    await removeFromGroup.mutateAsync(gi.id);
                                  }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Add template to group */}
                      {addingTemplateToGroup === group.id ? (
                        <div className="space-y-1">
                          {templates
                            .filter(tpl => !gItems.some(gi => gi.template_id === tpl.id))
                            .map(tpl => (
                              <button
                                key={tpl.id}
                                className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent rounded flex items-center gap-2 border"
                                onClick={async () => {
                                  await addToGroup.mutateAsync({ groupId: group.id, templateId: tpl.id });
                                  setAddingTemplateToGroup(null);
                                }}
                              >
                                <Plus className="w-3 h-3" />
                                <span className="truncate">{tpl.name}</span>
                                <Badge variant="outline" className="text-[10px] ml-auto">
                                  {getTemplateFilterSummary(tpl)}
                                </Badge>
                              </button>
                            ))}
                          {templates.filter(tpl => !gItems.some(gi => gi.template_id === tpl.id)).length === 0 && (
                            <p className="text-xs text-muted-foreground p-2">{t("automation.noSavedTemplates")}</p>
                          )}
                          <Button size="sm" variant="ghost" className="text-xs" onClick={() => setAddingTemplateToGroup(null)}>
                            {t("common.cancel")}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm" variant="outline" className="text-xs w-full"
                          onClick={() => setAddingTemplateToGroup(group.id)}
                          disabled={templates.length === 0}
                        >
                          <Plus className="w-3 h-3 mr-1" /> {t("automation.addToGroup")}
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        )}

        {/* ──── STEP 2: Preview ──── */}
        {step === 2 && (
          <div className="space-y-4">
            {kind === "store_list" && (
              <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs space-y-1">
                <p>
                  Aplicando <span className="font-semibold">{slQty}</span> em{" "}
                  <span className="font-semibold">{slTargetLabel}</span>
                  {slTargetType === "kit" && " (cada componente recebe quantidade × quantidade no kit)"}.
                </p>
                <p className="text-muted-foreground">
                  Demais lojas da campanha:{" "}
                  {slOthers === "empty" ? "serão esvaziadas" : "não serão alteradas"}.
                </p>
                {slIgnoredNames.length > 0 && (
                  <p className="text-amber-700 dark:text-amber-400">
                    Ignoradas / sem correspondência ({slIgnoredNames.length}): {slIgnoredNames.join(", ")}
                  </p>
                )}
              </div>
            )}
            {kind === "adjust_existing" && adjustSummary && (
              <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs">
                {adjustSummary.cells} {adjustSummary.cells === 1 ? "célula alterada" : "células alteradas"} em {adjustSummary.stores} {adjustSummary.stores === 1 ? "loja" : "lojas"}; {adjustSummary.kept} {adjustSummary.kept === 1 ? "loja sem quantidade foi mantida" : "lojas sem quantidade foram mantidas"}.
              </div>
            )}
            {/* Group ✅ */}
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-1.5 text-green-700 dark:text-green-400">
                <Check className="w-4 h-4" /> {t("automation.willUpdate")} ({uniqueUpdateStores} {t("automation.stores")})
              </h3>
              {updateRows.length > 0 && (
                <div className="max-h-40 overflow-auto mt-1 border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">{t("automation.store")}</TableHead>
                        <TableHead className="text-xs">{t("automation.item")}</TableHead>
                        <TableHead className="text-xs text-right">{t("automation.current")}</TableHead>
                        <TableHead className="text-xs text-center"></TableHead>
                        <TableHead className="text-xs text-right">{t("automation.new")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {updateRows.map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-xs py-1">{row.storeName}</TableCell>
                          <TableCell className="text-xs py-1">{row.pieceName}</TableCell>
                          <TableCell className="text-xs py-1 text-right">{row.currentQty}</TableCell>
                          <TableCell className="text-xs py-1 text-center"><ArrowRight className="w-3 h-3 mx-auto" /></TableCell>
                          <TableCell className="text-xs py-1 text-right font-semibold">{row.newQty}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>

            {/* Group ⚠️ */}
            {outsideRows.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4" /> {t("automation.outsideFilter")} ({uniqueOutsideStores} {t("automation.stores")})
                </h3>
                <div className="flex gap-2 mt-1 mb-1">
                  <Button size="sm" variant="outline" className="text-xs" onClick={() => setAllOutside("zero")}>
                    {t("automation.zeroAll")}
                  </Button>
                  <Button size="sm" variant="outline" className="text-xs" onClick={() => setAllOutside("keep")}>
                    {t("automation.keepAll")}
                  </Button>
                </div>
                <div className="max-h-40 overflow-auto border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">{t("automation.store")}</TableHead>
                        <TableHead className="text-xs">{t("automation.item")}</TableHead>
                        <TableHead className="text-xs text-right">{t("automation.currentQty")}</TableHead>
                        <TableHead className="text-xs">{t("automation.action")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {outsideRows.map((row, i) => {
                        const key = `${row.storeId}-${row.pieceId}`;
                        return (
                          <TableRow key={i}>
                            <TableCell className="text-xs py-1">{row.storeName}</TableCell>
                            <TableCell className="text-xs py-1">{row.pieceName}</TableCell>
                            <TableCell className="text-xs py-1 text-right">{row.currentQty}</TableCell>
                            <TableCell className="py-1">
                              <RadioGroup
                                value={outsideActions[key] || "keep"}
                                onValueChange={(v) => setOutsideActions(prev => ({ ...prev, [key]: v as OutsideFilterAction }))}
                                className="flex gap-3"
                              >
                                <div className="flex items-center gap-1">
                                  <RadioGroupItem value="keep" id={`keep-${key}`} />
                                  <Label htmlFor={`keep-${key}`} className="text-[10px]">{t("automation.keep")}</Label>
                                </div>
                                <div className="flex items-center gap-1">
                                  <RadioGroupItem value="zero" id={`zero-${key}`} />
                                  <Label htmlFor={`zero-${key}`} className="text-[10px]">{t("automation.zero")}</Label>
                                </div>
                              </RadioGroup>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* Group 🚫 Fora do filtro — NÃO recebem */}
            {excludedCount > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold flex items-center gap-1.5 text-muted-foreground">
                  <X className="w-4 h-4" />
                  🚫 Fora do filtro — NÃO recebem ({excludedCount} {excludedCount === 1 ? "loja" : "lojas"})
                </h3>
                <Input
                  placeholder="Buscar loja..."
                  value={excludedSearch}
                  onChange={(e) => setExcludedSearch(e.target.value)}
                  className="h-8 text-xs"
                />
                <div className="max-h-40 overflow-auto border rounded bg-muted/30">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">{t("automation.store")}</TableHead>
                        <TableHead className="text-xs">{t("automation.item")}</TableHead>
                        <TableHead className="text-xs text-right">Permanece</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {excludedRows.map((row, i) => {
                        const key = `${row.storeId}-${row.pieceId}`;
                        const action = row.group === "outside_with_value" ? (outsideActions[key] || "keep") : "keep";
                        const finalQty = action === "zero" ? 0 : row.currentQty;
                        return (
                          <TableRow key={i}>
                            <TableCell className="text-xs py-1">{row.storeName}</TableCell>
                            <TableCell className="text-xs py-1">{row.pieceName}</TableCell>
                            <TableCell className="text-xs py-1 text-right text-muted-foreground">
                              {row.currentQty} → {finalQty} (não muda)
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                {t("common.back")}
              </Button>
              <Button onClick={handleExecute} disabled={executing} className="flex-1">
                {executing ? t("common.loading") : t("automation.apply")}
              </Button>
            </div>
          </div>
        )}
          </div>
        </div>
      </DialogContent>

      {/* ──── Overwrite confirmation dialog ──── */}
      {overwriteDialog.open && createPortal(
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOverwriteDialog({ open: false, count: 0 })}
            onPointerDown={(e) => e.stopPropagation()}
          />
          {/* Modal */}
          <div 
            className="relative z-10 bg-background rounded-xl shadow-2xl w-full max-w-sm mx-4 max-h-[85vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Fechar */}
            <button
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              onClick={(e) => { e.stopPropagation(); setOverwriteDialog({ open: false, count: 0 }); }}
            >
              <X className="w-4 h-4" />
            </button>

            {/* Título */}
            <h2 className="text-lg font-semibold">Valores existentes encontrados</h2>

            {/* Aviso */}
            <div className="flex items-start gap-2.5 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-amber-700 dark:text-amber-400 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                <strong>{overwriteDialog.count} célula(s)</strong> nas lojas selecionadas já possuem valores preenchidos para as peças escolhidas.
              </p>
            </div>

            <p className="text-sm font-medium">O que deseja fazer com os valores existentes?</p>

            <div className="space-y-2">
              {/* Manter */}
              <button
                className="w-full flex items-start gap-3 p-3 rounded-lg border hover:border-primary/50 hover:bg-muted/50 transition-all text-left"
                onClick={(e) => { e.stopPropagation(); setOverwriteDialog({ open: false, count: 0 }); executePreview("keep"); }}
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Manter valores existentes</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">Apenas preenche células que estão vazias. Não altera o que já foi preenchido.</p>
                </div>
              </button>

              {/* Substituir */}
              <button
                className="w-full flex items-start gap-3 p-3 rounded-lg border hover:border-destructive/50 hover:bg-destructive/5 transition-all text-left"
                onClick={(e) => { e.stopPropagation(); setOverwriteDialog({ open: false, count: 0 }); executePreview("replace"); }}
              >
                <div className="w-8 h-8 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Apagar e substituir tudo</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">Substitui todos os valores existentes pelos novos definidos nesta automação.</p>
                </div>
              </button>

              {/* Somar */}
              <button
                className="w-full flex items-start gap-3 p-3 rounded-lg border hover:border-blue-500/50 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all text-left"
                onClick={(e) => { e.stopPropagation(); setOverwriteDialog({ open: false, count: 0 }); executePreview("sum"); }}
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Somar aos valores existentes</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">Adiciona os novos valores da automação aos valores já preenchidos nas células.</p>
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                className="px-4 py-2 text-sm font-medium border rounded-lg hover:bg-muted transition-colors"
                onClick={(e) => { e.stopPropagation(); setOverwriteDialog({ open: false, count: 0 }); }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <GroupRunReviewDialog
        open={reviewDialog.open}
        onOpenChange={(o) => setReviewDialog(prev => ({ ...prev, open: o }))}
        groupName={reviewDialog.groupName}
        validations={reviewDialog.validations}
        pieces={pieces}
        kits={kits}
        templates={templates}
        onReplaceItem={handleReplaceItem}
        onRemoveItemFromTemplate={handleRemoveItemFromTemplate}
        onToggleGroupItem={handleToggleGroupItemFromReview}
        onEditTemplate={handleEditTemplateFromReview}
        onConfirmRun={executeGroupRun}
      />

      <GroupRunErrorDialog
        open={errorDialog.open}
        onOpenChange={(o) => setErrorDialog(prev => ({ ...prev, open: o }))}
        groupName={errorDialog.groupName}
        results={errorDialog.results}
        onReview={() => {
          setErrorDialog(prev => ({ ...prev, open: false }));
          handleRunGroup(errorDialog.groupId);
        }}
      />

      <ImportAutomationsFromCampaignDialog
        open={importDialog.open}
        onOpenChange={(o) => setImportDialog(prev => ({ ...prev, open: o }))}
        mode={importDialog.mode}
        clientId={clientId}
        currentCampaignId={campaignId}
        currentPieces={pieces}
        currentKits={kits}
      />
    </Dialog>
  );
}
