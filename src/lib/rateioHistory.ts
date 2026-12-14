/**
 * Histórico de Desfazer/Refazer do Rateio, separado por versão
 * (campanha + origem + ajuste + fornecedor da negociação) e persistido em
 * sessionStorage. Módulo puro: sem React, para ser testável.
 */
export interface RateioHistoryChange {
  storeId: string;
  pieceId: string;
  oldVal: number;
  newVal: number;
}

export interface RateioHistoryEntry {
  id: string;
  label: string;
  createdAt: string;
  changes: RateioHistoryChange[];
}

export interface RateioHistoryState {
  entries: RateioHistoryEntry[];
  index: number;
}

export const RATEIO_HISTORY_LIMIT = 50;
export const RATEIO_HISTORY_MAX_BYTES = 2 * 1024 * 1024;
export const RATEIO_UNDO_CONFIRM_THRESHOLD = 200;
const STORAGE_PREFIX = "rateio_history:";

export const EMPTY_HISTORY: RateioHistoryState = { entries: [], index: -1 };

export function rateioHistoryKey(
  campaignId: string,
  rateioSource: string,
  adjustmentId?: string | null,
  negotiationSupplierId?: string | null,
): string {
  return [campaignId, rateioSource, adjustmentId ?? "", negotiationSupplierId ?? ""].join("|");
}

/** Label padrão quando a escrita não informa um. */
export function defaultHistoryLabel(label: string | undefined, cellCount: number): string {
  const trimmed = label?.trim();
  if (trimmed) return trimmed;
  return cellCount === 1 ? "Edição manual" : "Edição em lote";
}

/** Adiciona uma entrada descartando o "futuro" (refazer) e respeitando o limite. */
export function pushHistory(
  state: RateioHistoryState,
  entry: RateioHistoryEntry,
  limit = RATEIO_HISTORY_LIMIT,
): RateioHistoryState {
  const entries = [...state.entries.slice(0, state.index + 1), entry].slice(-limit);
  return { entries, index: entries.length - 1 };
}

export function canUndo(s: RateioHistoryState): boolean {
  return s.index >= 0 && s.index < s.entries.length;
}
export function canRedo(s: RateioHistoryState): boolean {
  return s.index < s.entries.length - 1;
}

/**
 * Separa as células que ainda estão no valor esperado (podem ser revertidas)
 * das que foram alteradas depois (ficam como estão).
 * direction "undo": compara com newVal e grava oldVal; "redo": o inverso.
 */
export function planHistoryStep(
  entry: RateioHistoryEntry,
  direction: "undo" | "redo",
  currentQty: (storeId: string, pieceId: string) => number,
): { apply: { storeId: string; pieceId: string; quantity: number }[]; skipped: number } {
  const apply: { storeId: string; pieceId: string; quantity: number }[] = [];
  let skipped = 0;
  for (const c of entry.changes) {
    const expected = direction === "undo" ? c.newVal : c.oldVal;
    const target = direction === "undo" ? c.oldVal : c.newVal;
    if ((currentQty(c.storeId, c.pieceId) || 0) !== expected) {
      skipped++;
      continue;
    }
    apply.push({ storeId: c.storeId, pieceId: c.pieceId, quantity: target });
  }
  return { apply, skipped };
}

function isValidState(v: unknown): v is RateioHistoryState {
  if (!v || typeof v !== "object") return false;
  const s = v as RateioHistoryState;
  return Array.isArray(s.entries) && typeof s.index === "number";
}

/** Serializa cortando as entradas mais antigas até caber no limite de bytes. */
export function serializeHistory(state: RateioHistoryState, maxBytes = RATEIO_HISTORY_MAX_BYTES): string {
  let s = state;
  let json = JSON.stringify(s);
  while (json.length > maxBytes && s.entries.length > 0) {
    const drop = Math.max(1, Math.ceil(s.entries.length / 10));
    const entries = s.entries.slice(drop);
    s = { entries, index: Math.max(-1, s.index - drop) };
    json = JSON.stringify(s);
  }
  return json;
}

export function loadHistory(key: string): RateioHistoryState {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return EMPTY_HISTORY;
    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) return EMPTY_HISTORY;
    const index = Math.min(Math.max(-1, parsed.index), parsed.entries.length - 1);
    return { entries: parsed.entries, index };
  } catch {
    return EMPTY_HISTORY;
  }
}

/** Erros de cota não quebram a tela: o histórico segue só em memória. */
export function saveHistory(key: string, state: RateioHistoryState): void {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + key, serializeHistory(state));
  } catch (err) {
    console.warn("Histórico do rateio mantido só em memória:", err);
  }
}
