import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { FIELD_OPERATIONS, type FieldOperation } from "@/lib/matrixFieldOperation";
import type { AdjustItem } from "@/lib/matrixAdjustExisting";
import type { CampaignPiece, CampaignKit } from "@/hooks/useMultiClientData";

export interface AdjustExistingPanelProps {
  pieces: CampaignPiece[];
  kits: CampaignKit[];
  selected: AdjustItem[];
  onSelectedChange: (items: AdjustItem[]) => void;
  operation: FieldOperation;
  onOperationChange: (op: FieldOperation) => void;
  value: string;
  onValueChange: (v: string) => void;
  conflicts: { piece: AdjustItem; kit: AdjustItem }[];
}

const keyOf = (i: { type: string; id: string }) => `${i.type}-${i.id}`;

/** Lista de peças/kits agrupada por Local (ordem do rateio) com operação e valor únicos. */
export function AdjustExistingPanel({
  pieces, kits, selected, onSelectedChange, operation, onOperationChange, value, onValueChange, conflicts,
}: AdjustExistingPanelProps) {
  const [search, setSearch] = useState("");
  const selectedKeys = useMemo(() => new Set(selected.map(keyOf)), [selected]);

  const groups = useMemo(() => {
    const all: (AdjustItem & { category: string })[] = [
      ...pieces.filter(p => !p.kit_only).map(p => ({ id: p.id, type: "piece" as const, code: p.code, name: p.name, category: p.category || "—" })),
      ...kits.map(k => ({ id: k.id, type: "kit" as const, code: k.code, name: k.name, category: (k as { category?: string | null }).category || "—" })),
    ];
    const s = search.trim().toLowerCase();
    const filtered = s ? all.filter(i => String(i.code).includes(s) || i.name.toLowerCase().includes(s)) : all;
    const map = new Map<string, typeof filtered>();
    for (const i of filtered) map.set(i.category, [...(map.get(i.category) ?? []), i]);
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
      .map(([category, items]) => ({ category, items: items.sort((a, b) => (a.code ?? 0) - (b.code ?? 0)) }));
  }, [pieces, kits, search]);

  const setMany = (items: AdjustItem[], on: boolean) => {
    const keys = new Set(items.map(keyOf));
    const rest = selected.filter(i => !keys.has(keyOf(i)));
    onSelectedChange(on ? [...rest, ...items.map(({ id, type, code, name }) => ({ id, type, code, name }))] : rest);
  };
  const toggle = (i: AdjustItem, on: boolean) => setMany([i], on);
  const visible = groups.flatMap(g => g.items);

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div>
        <Label className="mb-2 block text-sm font-semibold">Operação</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          {FIELD_OPERATIONS.map(o => (
            <button
              key={o.key} type="button" onClick={() => onOperationChange(o.key)}
              className={cn("rounded-lg border p-2 text-left text-sm transition-all",
                operation === o.key ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-background hover:border-primary/40")}
            >
              <span className="mr-1 font-semibold">{o.symbol}</span>{o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-end gap-2">
        <div>
          <Label htmlFor="adjust-value" className="text-sm font-semibold">Valor</Label>
          <Input id="adjust-value" type="number" min={0} step="any" inputMode="decimal" value={value}
            onChange={e => onValueChange(e.target.value)} className="mt-1 w-32" />
        </div>
        <p className="pb-2 text-[11px] text-muted-foreground">
          Vale para todos os itens marcados. Resultado arredondado para cima; ≤ 0 deixa a célula vazia. Lojas sem quantidade no item não mudam.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Buscar por código ou nome..." value={search} onChange={e => setSearch(e.target.value)} className="h-8 min-w-[12rem] flex-1 text-xs" />
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setMany(visible, true)}>Marcar todos</Button>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setMany(visible, false)}>Desmarcar todos</Button>
          <span className="text-xs font-medium">{selected.length} itens marcados</span>
        </div>
        <div className="max-h-72 overflow-y-auto rounded-md border bg-background">
          {groups.length === 0 && <p className="p-2 text-xs text-muted-foreground">Nenhum item encontrado.</p>}
          {groups.map(g => {
            const allOn = g.items.every(i => selectedKeys.has(keyOf(i)));
            return (
              <div key={g.category} className="border-b last:border-b-0">
                <div className="sticky top-0 z-10 flex items-center justify-between bg-muted px-3 py-1">
                  <span className="text-xs font-semibold">📍 {g.category}</span>
                  <Button size="sm" variant="ghost" className="h-6 text-[11px]" onClick={() => setMany(g.items, !allOn)}>
                    {allOn ? "Desmarcar grupo" : "Marcar grupo"}
                  </Button>
                </div>
                {g.items.map(i => {
                  const id = `adj-${keyOf(i)}`;
                  return (
                    <label key={id} htmlFor={id} className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-accent">
                      <Checkbox id={id} checked={selectedKeys.has(keyOf(i))} onCheckedChange={v => toggle(i, v === true)} />
                      <span className="w-10 font-mono text-xs">{i.code}</span>
                      {i.type === "kit" && <Badge variant="outline" className="text-[10px]">KIT</Badge>}
                      <span className="truncate">{i.name}</span>
                    </label>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {conflicts.length > 0 && (
        <div role="alert" className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
          {conflicts.map(c => (
            <p key={`${c.piece.id}-${c.kit.id}`} className="flex items-start gap-1">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
              A peça {c.piece.code} {c.piece.name} está no kit {c.kit.code} {c.kit.name}, que também está marcado — desmarque um dos dois
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
