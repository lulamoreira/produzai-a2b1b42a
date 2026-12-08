import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getThumbnailUrl } from "@/lib/imageUrl";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { GripVertical, Edit3, Trash2, CheckSquare, Package, Palette, Copy, MoreVertical, Flag, Send } from "lucide-react";
import { describeSupplierChange, type ResolvedSupplierChange } from "@/lib/supplierChangeMarkers";
import PieceThumbnail from "@/components/PieceThumbnail";
import PieceImageDropZone from "@/components/PieceImageDropZone";
import KitImageDropZone from "@/components/KitImageDropZone";

import CampaignPieceImageUpload from "@/components/CampaignPieceImageUpload";
import type { CampaignPiece, ClientStore, CampaignKit, CampaignKitPiece } from "@/hooks/useMultiClientData";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

/** Long text clamped to a few lines with an expand/collapse toggle. */
function ExpandableText({ text, className }: { text: string; className?: string }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  if (!text) return <span className={className}>—</span>;
  const isLong = text.length > 180 || text.split("\n").length > 3;
  if (!isLong) return <span className={`whitespace-pre-wrap ${className ?? ""}`}>{text}</span>;
  return (
    <span className={className}>
      <span className={`whitespace-pre-wrap ${expanded ? "" : "line-clamp-3"}`}>{text}</span>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="block text-xs font-medium text-primary hover:underline mt-0.5"
      >
        {expanded ? t("pieces.showLess") : t("pieces.showMore")}
      </button>
    </span>
  );
}

/** Badge shown when the item is flagged to suppliers as new/changed in a renegotiation. */
function SupplierChangeBadge({ marker }: { marker?: ResolvedSupplierChange }) {
  if (!marker) return null;
  const title = `Sinalizado ao fornecedor — ${describeSupplierChange(marker)}${marker.note ? ` · ${marker.note}` : ""}`;
  return (
    <span title={title} className="inline-flex items-center gap-1 text-[10px] bg-warning/15 text-foreground border border-warning/40 font-semibold px-1.5 py-0.5 rounded whitespace-nowrap">
      <Flag className="w-3 h-3 text-warning" aria-hidden />
      {marker.change_type === "new" ? "Nova p/ fornecedor" : "Alterada p/ fornecedor"}
    </span>
  );
}

/** Target passed to the "flag to supplier" action. */
export type SupplierChangeFlagTarget = { kind: "piece" | "kit"; id: string; code: number; name: string };

// Unified row type
export type UnifiedRow = 
  | { type: "piece"; data: CampaignPiece }
  | { type: "kit"; data: CampaignKit; kitPieces: CampaignKitPiece[]; allPieces: CampaignPiece[] };

interface SortableRowProps {
  row: UnifiedRow;
  pieceTotal: number;
  canEditPieces: boolean;
  canDeletePieces: boolean;
  onEdit: (piece: CampaignPiece) => void;
  onDelete: (id: string) => void;
  onDistribute: (piece: CampaignPiece) => void;
  onMarkKitOnly: (piece: CampaignPiece) => void;
  onToggleMockup: (piece: CampaignPiece) => void;
  onKitClick: (kit: CampaignKit, opts?: { focusLocation?: boolean }) => void;
  onDeleteKit: (id: string) => void;
  onToggleKitMockup: (kit: CampaignKit) => void;
  onDuplicate: (piece: CampaignPiece) => void;
  onDuplicateKit: (kit: CampaignKit) => void;
  isDistributed: boolean;
  qtyMap: Record<string, number>;
  stores: ClientStore[];
  kitCategory: string;
  customFieldLabels?: (string | null)[];
  visibleColumns?: Record<string, boolean>;
  selectedPieceIds?: string[];
  onToggleSelection?: (id: string) => void;
  /** When true the order is fixed by code and dragging is disabled. */
  disableDrag?: boolean;
  /** Name of the parent kit when this piece is a kit component (kit_only). */
  parentKitName?: string;
  /** When false, the Modelo (store_category) column is hidden because no piece uses it. */
  hasStoreCategory?: boolean;
  /** Supplier change marker for this row (renegotiations only). */
  supplierChange?: ResolvedSupplierChange;
  /** When set, the ⋮ menu offers "Sinalizar ao fornecedor". */
  onFlagSupplierChange?: (target: SupplierChangeFlagTarget) => void;
  /** When set, the ⋮ menu offers "Exportar para campanha" (piece). */
  onExportPiece?: (piece: CampaignPiece) => void;
  /** When set, the ⋮ menu offers "Exportar kit para campanha". */
  onExportKit?: (kit: CampaignKit) => void;
}

function SortableRow({
  row, pieceTotal, canEditPieces, canDeletePieces,
  onEdit, onDelete, onDistribute, onMarkKitOnly, onToggleMockup, onKitClick, onDeleteKit, onToggleKitMockup, onDuplicate, onDuplicateKit,
  isDistributed, kitCategory, customFieldLabels, visibleColumns,
  selectedPieceIds, onToggleSelection, disableDrag, hasStoreCategory = true, parentKitName,
  supplierChange, onFlagSupplierChange, onExportPiece, onExportKit,
}: SortableRowProps) {
  const { t } = useTranslation();
  const id = row.type === "piece" ? row.data.id : `kit-${row.data.id}`;
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id, disabled: disableDrag });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (row.type === "kit") {
    const kit = row.data;
    const kitPieceDetails = row.kitPieces.map(kp => row.allPieces.find(p => p.id === kp.piece_id)).filter(Boolean);
    return (
      <TableRow ref={setNodeRef} style={style} className="bg-primary/5 hover:bg-primary/10">
        <TableCell className="w-10 p-2 text-center">
          {/* Kit row doesn't have a checkbox for now as per instructions */}
        </TableCell>
        {canEditPieces && (
          <TableCell className="w-8 p-1">
            {!disableDrag && (
              <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground">
                <GripVertical className="w-4 h-4" />
              </button>
            )}
          </TableCell>
        )}
        {(!visibleColumns || visibleColumns.code) && (
          <TableCell>
            <div className="flex items-center gap-2">
              <KitImageDropZone kit={kit} canEdit={canEditPieces} />
              <span className="font-bold text-primary">{kit.code}</span>
            </div>
          </TableCell>
        )}
        {(!visibleColumns || visibleColumns.location) && (
          <TableCell className="text-muted-foreground hidden sm:table-cell">
            {canEditPieces ? (
              <button
                type="button"
                title="Editar local e sublocal"
                aria-label="Editar local e sublocal"
                className="text-left cursor-pointer hover:underline hover:text-foreground"
                onClick={() => onKitClick(kit, { focusLocation: true })}
              >
                {kitCategory || "—"}
              </button>
            ) : (kitCategory || "—")}
          </TableCell>
        )}
        <TableCell>
          <button
            className="font-medium text-left hover:text-primary hover:underline transition-colors w-full"
            onClick={() => onKitClick(kit)}
          >
            <span className="flex items-center gap-1.5">
              {kit.name}
              {kit.is_mockup && <span className="text-[10px] bg-amber-500/20 text-amber-700 font-bold px-1.5 py-0.5 rounded">{t("common.mockup")}</span>}
              {(kit as any).is_new && <span className="bg-green-500 text-white text-[9px] px-1.5 rounded-full font-bold">{t("common.new")}</span>}
              <SupplierChangeBadge marker={supplierChange} />
            </span>
            <span className="text-[11px] text-muted-foreground block truncate max-w-[40ch]">
              {kitPieceDetails.length} {t("pieces.pieceCountShort")}: {kitPieceDetails.map(p => p!.name).join(", ") || t("common.none")}
            </span>
          </button>
        </TableCell>
        {(!visibleColumns || visibleColumns.size) && (
          <TableCell className="text-sm text-muted-foreground hidden md:table-cell">—</TableCell>
        )}
        {hasStoreCategory && (!visibleColumns || visibleColumns.store_category) && (
          <TableCell className="hidden lg:table-cell">—</TableCell>
        )}
        {(!visibleColumns || visibleColumns.specification) && (
          <TableCell className="text-sm text-muted-foreground hidden lg:table-cell min-w-[300px]">—</TableCell>
        )}
        {(!visibleColumns || visibleColumns.installation_instructions) && (
          <TableCell className="text-sm text-muted-foreground hidden xl:table-cell min-w-[250px]">—</TableCell>
        )}
        
        {customFieldLabels?.map((label, i) => {
          if (!label) return null;
          if (visibleColumns && !visibleColumns[`custom_field_${i + 1}`]) return null;
          return <TableCell key={`custom-${i}`} className="text-sm text-muted-foreground hidden xl:table-cell">—</TableCell>;
        })}

        <TableCell className="text-center font-semibold">{pieceTotal}</TableCell>
        {(canEditPieces || canDeletePieces) && (
          <TableCell>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t("common.actions")}>
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px]">
                {canEditPieces && (
                  <DropdownMenuItem onClick={() => onKitClick(kit)}>
                    <Edit3 className="w-4 h-4 mr-2" /> {t("pieces.editKit")}
                  </DropdownMenuItem>
                )}
                {canEditPieces && (
                  <DropdownMenuItem onClick={() => onDuplicateKit(kit)}>
                    <Copy className="w-4 h-4 mr-2" /> {t("pieces.duplicateKit")}
                  </DropdownMenuItem>
                )}
                {canEditPieces && onExportKit && (
                  <DropdownMenuItem onClick={() => onExportKit(kit)}>
                    <Send className="w-4 h-4 mr-2" /> Exportar kit para campanha
                  </DropdownMenuItem>
                )}
                {canEditPieces && onFlagSupplierChange && (
                  <DropdownMenuItem onClick={() => onFlagSupplierChange({ kind: "kit", id: kit.id, code: kit.code, name: kit.name })}>
                    <Flag className={`w-4 h-4 mr-2 ${supplierChange ? "text-warning" : ""}`} />
                    {supplierChange ? "Editar sinalização ao fornecedor" : "Sinalizar ao fornecedor"}
                  </DropdownMenuItem>
                )}
                {canEditPieces && (
                  <DropdownMenuItem onClick={() => onToggleKitMockup(kit)}>
                    <Palette className={`w-4 h-4 mr-2 ${kit.is_mockup ? "text-amber-600" : ""}`} />
                    {kit.is_mockup ? t("pieces.removeMockup") : t("pieces.markMockup")}
                  </DropdownMenuItem>
                )}
                {canDeletePieces && (
                  <>
                    <DropdownMenuSeparator />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                          <Trash2 className="w-4 h-4 mr-2" /> {t("pieces.deleteKit")}
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("pieces.deleteKitQuestion")}</AlertDialogTitle>
                          <AlertDialogDescription>{t("pieces.deleteKitDesc")}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDeleteKit(kit.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{t("common.delete")}</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </TableCell>
        )}
      </TableRow>
    );
  }

  // Regular piece row
  const piece = row.data;
  const isSelected = selectedPieceIds?.includes(piece.id) ?? false;
  const isKitPiece = !!piece.kit_only;
  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={
        isSelected
          ? "bg-primary/5 hover:bg-primary/10"
          : isKitPiece
            ? "bg-muted/40 hover:bg-muted/60"
            : undefined
      }
    >
      <TableCell className="w-10 p-2">
        <div className="flex justify-center">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <Checkbox 
                    checked={selectedPieceIds?.includes(piece.id)} 
                    onCheckedChange={() => onToggleSelection?.(piece.id)}
                    aria-label={piece.kit_only ? "Selecionar peça de kit" : "Selecionar peça"}
                  />
                </div>
              </TooltipTrigger>
              {piece.kit_only && (
                <TooltipContent>
                  <p>Selecionar para recotação — o kit pai será incluído automaticamente.</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>
      </TableCell>
      {canEditPieces && (
        <TableCell className="w-8 p-1">
          {!disableDrag && (
            <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground">
              <GripVertical className="w-4 h-4" />
            </button>
          )}
        </TableCell>
      )}
      {(!visibleColumns || visibleColumns.code) && (
        <TableCell>
          <div className={`flex items-center gap-2 ${isKitPiece ? "ml-4" : ""}`}>
            <PieceImageDropZone piece={piece} canEdit={canEditPieces} />
            <span className="font-bold text-primary">{piece.code}</span>
          </div>
        </TableCell>
      )}
      {(!visibleColumns || visibleColumns.location) && (
        <TableCell className="text-muted-foreground hidden sm:table-cell">
          {canEditPieces && !piece.id.startsWith("optimistic-") ? (
            <button
              type="button"
              title="Editar local e sublocal"
              aria-label="Editar local e sublocal"
              className="text-left cursor-pointer hover:underline hover:text-foreground"
              onClick={() => onEdit({ ...piece, __focusLocation: true } as CampaignPiece)}
            >
              {piece.sub_location ? `${piece.category} / ${piece.sub_location}` : piece.category}
            </button>
          ) : (piece.sub_location ? `${piece.category} / ${piece.sub_location}` : piece.category)}
        </TableCell>
      )}
      <TableCell>
        <button
          className="font-medium text-left hover:text-primary hover:underline transition-colors w-full disabled:opacity-60 disabled:cursor-not-allowed"
          onClick={() => onEdit(piece)}
          disabled={piece.id.startsWith("optimistic-")}
        >
          <span className={`flex items-center gap-1.5 flex-wrap ${isKitPiece ? "ml-4" : ""}`}>
            {piece.name}
            {isKitPiece && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-primary/10 text-primary font-semibold px-1.5 py-0.5 rounded whitespace-nowrap">
                <Package className="w-3 h-3" />
                {t("pieces.kitPieceBadge")}
              </span>
            )}
            {piece.is_mockup && <span className="text-[10px] bg-amber-500/20 text-amber-700 font-bold px-1.5 py-0.5 rounded">{t("common.mockup")}</span>}
            {(piece as any).is_new && <span className="bg-green-500 text-white text-[9px] px-1.5 rounded-full font-bold">{t("common.new")}</span>}
            <SupplierChangeBadge marker={supplierChange} />
          </span>
          {isKitPiece && parentKitName && (
            <span className="block text-xs text-muted-foreground italic">↳ Kit: {parentKitName}</span>
          )}
        </button>
      </TableCell>
      {(!visibleColumns || visibleColumns.size) && (
        <TableCell className="text-sm text-muted-foreground hidden md:table-cell w-[140px] min-w-[140px] whitespace-nowrap">{piece.size || "—"}</TableCell>
      )}
      {hasStoreCategory && (!visibleColumns || visibleColumns.store_category) && (
        <TableCell className="hidden lg:table-cell">
          {piece.store_category ? (
            <span className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded">{piece.store_category}</span>
          ) : "—"}
        </TableCell>
      )}
      {(!visibleColumns || visibleColumns.specification) && (
        <TableCell className="text-sm text-muted-foreground hidden lg:table-cell min-w-[420px] max-w-[720px]">
          <ExpandableText text={piece.specification ?? ""} />
        </TableCell>
      )}
      {(!visibleColumns || visibleColumns.installation_instructions) && (
        <TableCell className="text-sm text-muted-foreground hidden xl:table-cell min-w-[250px] max-w-[400px]">
          <ExpandableText text={piece.installation_instructions ?? ""} />
        </TableCell>
      )}
      
      {customFieldLabels?.map((label, i) => {
        if (!label) return null;
        if (visibleColumns && !visibleColumns[`custom_field_${i + 1}`]) return null;
        const value = (piece as any)[`custom_field_${i + 1}`];
        return <TableCell key={`custom-${i}`} className="text-sm text-muted-foreground hidden xl:table-cell whitespace-nowrap">{value || "—"}</TableCell>;
      })}

      <TableCell className="text-center font-semibold">{pieceTotal}</TableCell>
      {(canEditPieces || canDeletePieces) && (
        <TableCell>
          <DropdownMenu>
            {(() => { const isOptimistic = piece.id.startsWith("optimistic-"); return <>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t("common.actions")} disabled={isOptimistic}>
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[240px]">
              {canEditPieces && (
                <CampaignPieceImageUpload piece={piece} canEdit asMenuItem />
              )}
              {canEditPieces && (
                <DropdownMenuItem onClick={() => onDistribute(piece)} disabled={isOptimistic}>
                  <CheckSquare className={`w-4 h-4 mr-2 ${isDistributed ? "text-primary" : ""}`} />
                  {isDistributed ? t("pieces.removeFromAllStores") : t("pieces.distributeToCompatible")}
                </DropdownMenuItem>
              )}
              {canEditPieces && (
                <DropdownMenuItem onClick={() => onMarkKitOnly(piece)} disabled={isOptimistic}>
                  <Package className="w-4 h-4 mr-2" /> {t("pieces.markKitOnly")}
                </DropdownMenuItem>
              )}
              {canEditPieces && (
                <DropdownMenuItem onClick={() => onToggleMockup(piece)} disabled={isOptimistic}>
                  <Palette className={`w-4 h-4 mr-2 ${piece.is_mockup ? "text-amber-600" : ""}`} />
                  {piece.is_mockup ? t("pieces.removeMockup") : t("pieces.markMockup")}
                </DropdownMenuItem>
              )}
              {canEditPieces && onFlagSupplierChange && (
                <DropdownMenuItem onClick={() => onFlagSupplierChange({ kind: "piece", id: piece.id, code: piece.code, name: piece.name })} disabled={isOptimistic}>
                  <Flag className={`w-4 h-4 mr-2 ${supplierChange ? "text-warning" : ""}`} />
                  {supplierChange ? "Editar sinalização ao fornecedor" : "Sinalizar ao fornecedor"}
                </DropdownMenuItem>
              )}
              {canEditPieces && (
                <DropdownMenuItem onClick={() => onDuplicate(piece)} disabled={isOptimistic}>
                  <Copy className="w-4 h-4 mr-2" /> {t("pieces.duplicatePiece")}
                </DropdownMenuItem>
              )}
              {canEditPieces && onExportPiece && (
                <DropdownMenuItem onClick={() => onExportPiece(piece)} disabled={isOptimistic}>
                  <Send className="w-4 h-4 mr-2" /> Exportar para campanha
                </DropdownMenuItem>
              )}
              {canEditPieces && (
                <DropdownMenuItem onClick={() => onEdit(piece)} disabled={isOptimistic}>
                  <Edit3 className="w-4 h-4 mr-2" /> {t("pieces.editPiece")}
                </DropdownMenuItem>
              )}
              {canDeletePieces && (
                <>
                  <DropdownMenuSeparator />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={isOptimistic} className="text-destructive focus:text-destructive">
                        <Trash2 className="w-4 h-4 mr-2" /> {t("pieces.deletePiece")}
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t("pieces.deletePieceQuestion")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("pieces.deletePieceDesc")}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(piece.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{t("common.delete")}</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </DropdownMenuContent>
            </>; })()}
          </DropdownMenu>
        </TableCell>
      )}
    </TableRow>
  );
}

interface SortablePiecesTableProps {
  pieces: CampaignPiece[];
  kits: CampaignKit[];
  kitPieces: CampaignKitPiece[];
  allPieces: CampaignPiece[]; // includes kit_only pieces for kit detail display
  stores: ClientStore[];
  qtyMap: Record<string, number>;
  canEditPieces: boolean;
  canDeletePieces: boolean;
  onEdit: (piece: CampaignPiece) => void;
  onDelete: (id: string) => void;
  onDistribute: (piece: CampaignPiece) => void;
  onMarkKitOnly: (piece: CampaignPiece) => void;
  onToggleMockup: (piece: CampaignPiece) => void;
  onKitClick: (kit: CampaignKit, opts?: { focusLocation?: boolean }) => void;
  onDeleteKit: (id: string) => void;
  onToggleKitMockup: (kit: CampaignKit) => void;
  onDuplicate: (piece: CampaignPiece) => void;
  onDuplicateKit: (kit: CampaignKit) => void;
  onReorder: (rows: UnifiedRow[]) => void;
  customFieldLabels?: (string | null)[];
  visibleColumns?: Record<string, boolean>;
  selectedPieceIds?: string[];
  onToggleSelection?: (id: string) => void;
  onToggleSelectAll?: (checked: boolean) => void;
  /** When true, rows are sorted by code (ascending) and drag-to-reorder is disabled. */
  sortByCode?: boolean;
  /** Supplier change markers keyed by `piece:<id>` / `kit:<id>` (renegotiations only). */
  supplierChangeByItem?: Map<string, ResolvedSupplierChange>;
  onFlagSupplierChange?: (target: SupplierChangeFlagTarget) => void;
  onExportPiece?: (piece: CampaignPiece) => void;
  onExportKit?: (kit: CampaignKit) => void;
}

export default function SortablePiecesTable({
  pieces, kits, kitPieces: kitPiecesList, allPieces, stores, qtyMap,
  canEditPieces, canDeletePieces,
  onEdit, onDelete, onDistribute, onMarkKitOnly, onToggleMockup, onKitClick, onDeleteKit, onToggleKitMockup, onDuplicate, onDuplicateKit, onReorder,
  customFieldLabels, visibleColumns,
  selectedPieceIds, onToggleSelection, onToggleSelectAll, sortByCode = false,
  supplierChangeByItem, onFlagSupplierChange, onExportPiece, onExportKit,
}: SortablePiecesTableProps) {
  const { t } = useTranslation();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Build unified sorted list
  const unifiedRows = useMemo<UnifiedRow[]>(() => {
    const rows: (UnifiedRow & { display_order: number })[] = [
      ...pieces.map(p => ({ type: "piece" as const, data: p, display_order: p.display_order })),
      ...kits.map(k => ({
        type: "kit" as const,
        data: k,
        kitPieces: kitPiecesList.filter(kp => kp.kit_id === k.id),
        allPieces,
        display_order: k.display_order,
      })),
    ];
    if (sortByCode) {
      // Fixed order by code (ascending); display_order only breaks ties.
      rows.sort((a, b) =>
        (Number(a.data.code ?? 0) - Number(b.data.code ?? 0)) ||
        (a.display_order - b.display_order)
      );
    } else {
      rows.sort((a, b) => a.display_order - b.display_order);
    }
    return rows;
  }, [pieces, kits, kitPiecesList, allPieces, sortByCode]);

  const rowIds = useMemo(() => unifiedRows.map(r => r.type === "piece" ? r.data.id : `kit-${r.data.id}`), [unifiedRows]);

  // Hide the Modelo column entirely when no piece in this campaign uses it.
  const hasStoreCategory = useMemo(() => pieces.some(p => !!p.store_category), [pieces]);

  // Parent kit name for kit component pieces (kit_only), shown as visual differentiation.
  const parentKitNameByPieceId = useMemo(() => {
    const map = new Map<string, string>();
    const kitNameById = new Map(kits.map(k => [k.id, k.name]));
    for (const kp of kitPiecesList) {
      const kitName = kitNameById.get(kp.kit_id);
      if (kitName) map.set(kp.piece_id, kitName);
    }
    return map;
  }, [kits, kitPiecesList]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = rowIds.indexOf(String(active.id));
    const newIndex = rowIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...unifiedRows];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    onReorder(reordered);
  };

  const getIsDistributed = (piece: CampaignPiece) => {
    const autoStores = stores.filter(s => s.auto_distribute);
    const targetStores = piece.store_category === t("common.allFeminine") || !piece.store_category
      ? autoStores
      : autoStores.filter(s => s.store_model === piece.store_category);
    return targetStores.some(s => qtyMap[`${s.id}-${piece.id}`]);
  };

  const getKitTotal = (kit: CampaignKit) => {
    const kpForKit = kitPiecesList.filter(kp => kp.kit_id === kit.id);
    if (kpForKit.length === 0) return 0;
    return stores.reduce((total, store) => {
      const minQty = Math.min(...kpForKit.map(kp => {
        const storeQty = qtyMap[`${store.id}-${kp.piece_id}`] || 0;
        return Math.floor(storeQty / (kp.quantity || 1));
      }));
      return total + (minQty === Infinity ? 0 : minQty);
    }, 0);
  };

  const getKitCategory = (kit: CampaignKit) => {
    const cat = (kit.category ?? "").trim();
    const sub = ((kit as any).sub_location ?? "").trim();

    if (cat || sub) return sub ? `${cat} / ${sub}` : cat;

    const kpForKit = kitPiecesList.filter(kp => kp.kit_id === kit.id);
    if (kpForKit.length === 0) return "";

    const firstPiece = allPieces.find(p => p.id === kpForKit[0].piece_id);
    if (!firstPiece) return "";

    return firstPiece.sub_location ? `${firstPiece.category} / ${firstPiece.sub_location}` : firstPiece.category;
  };

  return (
    <div className="border border-border rounded-lg overflow-x-auto -mx-1 sm:mx-0">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 p-2 text-center">
                <Checkbox 
                  checked={pieces.length > 0 && pieces.every(p => selectedPieceIds?.includes(p.id))}
                  onCheckedChange={(checked) => onToggleSelectAll?.(!!checked)}
                />
              </TableHead>
              {canEditPieces && <TableHead className="w-8" />}
              {(!visibleColumns || visibleColumns.code) && (
                <TableHead className="w-[70px]">{t("common.code")}</TableHead>
              )}
              {(!visibleColumns || visibleColumns.location) && (
                <TableHead className="hidden sm:table-cell">{t("pieces.locationInStore")}</TableHead>
              )}
              <TableHead>{t("common.name")}</TableHead>
              {(!visibleColumns || visibleColumns.size) && (
                <TableHead className="hidden md:table-cell w-[140px] min-w-[140px]">{t("pieces.measures")}</TableHead>
              )}
              {hasStoreCategory && (!visibleColumns || visibleColumns.store_category) && (
                <TableHead className="hidden lg:table-cell">{t("common.model")}</TableHead>
              )}
              {(!visibleColumns || visibleColumns.specification) && (
                <TableHead className="hidden lg:table-cell">{t("pieces.specification")}</TableHead>
              )}
              {(!visibleColumns || visibleColumns.installation_instructions) && (
                <TableHead className="hidden xl:table-cell">{t("pieces.installationInstructions")}</TableHead>
              )}
              
              {customFieldLabels?.map((label, i) => {
                if (!label) return null;
                if (visibleColumns && !visibleColumns[`custom_field_${i + 1}`]) return null;
                return <TableHead key={`custom-head-${i}`} className="hidden xl:table-cell">{label}</TableHead>;
              })}

              <TableHead className="text-center w-[60px]">{t("pieces.qtyDistributed")}</TableHead>
              {(canEditPieces || canDeletePieces) && <TableHead className="w-[56px]">{t("common.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            <TableBody>
              {unifiedRows.map((row) => {
                const id = row.type === "piece" ? row.data.id : `kit-${row.data.id}`;
                const pieceTotal = row.type === "piece"
                  ? stores.reduce((s, st) => s + (qtyMap[`${st.id}-${row.data.id}`] || 0), 0)
                  : getKitTotal(row.data);
                return (
                  <SortableRow
                    key={id}
                    row={row}
                    pieceTotal={pieceTotal}
                    canEditPieces={canEditPieces}
                    canDeletePieces={canDeletePieces}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onDistribute={onDistribute}
                    onMarkKitOnly={onMarkKitOnly}
                    onToggleMockup={onToggleMockup}
                    onKitClick={onKitClick}
                    onDeleteKit={onDeleteKit}
                    onToggleKitMockup={onToggleKitMockup}
                    onDuplicate={onDuplicate}
                    onDuplicateKit={onDuplicateKit}
                    isDistributed={row.type === "piece" ? getIsDistributed(row.data) : false}
                    qtyMap={qtyMap}
                    stores={stores}
                    kitCategory={row.type === "kit" ? getKitCategory(row.data) : ""}
                    customFieldLabels={customFieldLabels}
                    visibleColumns={visibleColumns}
                    selectedPieceIds={selectedPieceIds}
                    onToggleSelection={onToggleSelection}
                    disableDrag={sortByCode}
                    hasStoreCategory={hasStoreCategory}
                    parentKitName={row.type === "piece" ? parentKitNameByPieceId.get(row.data.id) : undefined}
                    supplierChange={supplierChangeByItem?.get(`${row.type}:${row.data.id}`)}
                    onFlagSupplierChange={onFlagSupplierChange}
                    onExportPiece={onExportPiece}
                    onExportKit={onExportKit}
                  />
                );
              })}
            </TableBody>
          </SortableContext>
        </Table>
      </DndContext>
    </div>
  );
}
