/**
 * Automação "Ajustar quantidades existentes" (pura, sem UI).
 * Aplica uma operação sobre a quantidade que cada loja JÁ tem nos itens marcados.
 * Loja sem quantidade (≤ 0) no item não é alterada.
 */
import type { FieldOperation } from "@/lib/matrixFieldOperation";

export type AdjustItem = { id: string; type: "piece" | "kit"; code: number; name: string };
export type KitPieceLink = { kit_id: string; piece_id: string; quantity: number };
export type AdjustConfig = { operation: FieldOperation; value: number };

export type AdjustChange = {
  storeId: string;
  pieceId: string;
  /** rótulo do item marcado (peça ou kit → componente) */
  label: string;
  before: number;
  after: number;
};

/** Resultado arredondado para cima; ≤ 0 vira 0 (célula vazia). */
export function applyAdjustOp(current: number, op: FieldOperation, value: number): number {
  let q: number;
  switch (op) {
    case "divide": q = current / value; break;
    case "add": q = current + value; break;
    case "subtract": q = current - value; break;
    default: q = current * value;
  }
  const r = Math.ceil(q - 1e-9);
  return r > 0 ? r : 0;
}

export function isValidAdjustValue(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

/** Peças marcadas que também estão num kit marcado. */
export function findAdjustConflicts(items: AdjustItem[], kitPieces: KitPieceLink[]) {
  const kits = items.filter(i => i.type === "kit");
  const out: { piece: AdjustItem; kit: AdjustItem }[] = [];
  for (const p of items.filter(i => i.type === "piece")) {
    for (const k of kits) {
      if (kitPieces.some(kp => kp.kit_id === k.id && kp.piece_id === p.id)) out.push({ piece: p, kit: k });
    }
  }
  return out;
}

/** Mesma fórmula do rateio: mínimo de floor(qtd peça / qtd no kit). */
export function kitQty(kitId: string, storeId: string, kitPieces: KitPieceLink[], qtyMap: Record<string, number>): number {
  const comps = kitPieces.filter(kp => kp.kit_id === kitId);
  if (comps.length === 0) return 0;
  let min = Infinity;
  for (const kp of comps) {
    const q = Math.floor((qtyMap[`${storeId}-${kp.piece_id}`] || 0) / (kp.quantity || 1));
    if (q < min) min = q;
  }
  return min === Infinity ? 0 : min;
}

export function buildAdjustChanges(args: {
  storeIds: string[];
  items: AdjustItem[];
  kitPieces: KitPieceLink[];
  qtyMap: Record<string, number>;
  pieceLabel: (pieceId: string) => string;
  config: AdjustConfig;
}): { changes: AdjustChange[]; storesWithoutQty: number } {
  const { storeIds, items, kitPieces, qtyMap, pieceLabel, config } = args;
  const changes: AdjustChange[] = [];
  let storesWithoutQty = 0;
  if (!isValidAdjustValue(config.value)) return { changes, storesWithoutQty: 0 };
  for (const storeId of storeIds) {
    const delta = new Map<string, { d: number; label: string }>();
    let hadAny = false;
    for (const it of items) {
      if (it.type === "piece") {
        const cur = qtyMap[`${storeId}-${it.id}`] || 0;
        if (cur <= 0) continue;
        hadAny = true;
        const e = delta.get(it.id);
        const d = applyAdjustOp(cur, config.operation, config.value) - cur;
        delta.set(it.id, { d: (e?.d ?? 0) + d, label: `${it.code} ${it.name}` });
      } else {
        const cur = kitQty(it.id, storeId, kitPieces, qtyMap);
        if (cur <= 0) continue;
        hadAny = true;
        const nk = applyAdjustOp(cur, config.operation, config.value);
        for (const kp of kitPieces.filter(k => k.kit_id === it.id)) {
          const e = delta.get(kp.piece_id);
          const d = (nk - cur) * (kp.quantity || 1);
          const label = `KIT ${it.code} ${it.name} (${cur} → ${nk}) · ${pieceLabel(kp.piece_id)}`;
          delta.set(kp.piece_id, { d: (e?.d ?? 0) + d, label: e ? `${e.label} + ${label}` : label });
        }
      }
    }
    if (!hadAny) { storesWithoutQty++; continue; }
    for (const [pieceId, { d, label }] of delta) {
      const before = qtyMap[`${storeId}-${pieceId}`] || 0;
      const after = Math.max(0, Math.ceil(before + d));
      if (after !== before) changes.push({ storeId, pieceId, label, before, after });
    }
  }
  return { changes, storesWithoutQty };
}

export function parseAdjustConfig(raw: unknown): AdjustConfig {
  const a = (raw && typeof raw === "object" ? raw : {}) as { operation?: unknown; value?: unknown };
  const op = a.operation;
  return {
    operation: op === "divide" || op === "add" || op === "subtract" ? op : "multiply",
    value: Number(a.value) > 0 ? Number(a.value) : 1,
  };
}
