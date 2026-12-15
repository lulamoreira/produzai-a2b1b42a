import {
  sourceQuantityPerStore,
  type MatrixImportChange,
  type MatrixImportQuantity,
  type MatrixKitLink,
} from "@/lib/matrixImportPrefill";

export interface KitNewPieceFillInput {
  kitId: string;
  /** Peça que acabou de entrar no kit. */
  pieceId: string;
  /** Quantidade dessa peça por kit (mínimo 1). */
  qtyPerKit: number;
  /** Vínculos do kit (pode incluir a peça nova; ela é ignorada na conta do kit). */
  links: MatrixKitLink[];
  /** Quantidades por loja das peças do kit, incluindo a peça nova. */
  quantities: MatrixImportQuantity[];
  /** true quando a peça também pertence a outro kit ativo. */
  pieceIsShared: boolean;
}

/**
 * Regra: incluir uma peça num kit nunca muda a quantidade do kit.
 * A quantidade do kit por loja é a que ele tinha ANTES da inclusão (calculada
 * só pelos outros componentes); a peça nova recebe kit × qtd por kit em cada
 * loja. Nunca reduz: peça exclusiva fica com o maior valor entre o atual e o
 * necessário; peça compartilhada com outro kit soma o necessário ao atual.
 * Kit sem outros componentes (kit novo) não gera alteração.
 */
export function planKitNewPieceFill(input: KitNewPieceFillInput): MatrixImportChange[] {
  const { kitId, pieceId, links, quantities, pieceIsShared } = input;
  const qtyPerKit = Math.max(1, Math.floor(Number(input.qtyPerKit) || 1));
  const others = links.filter((l) => l.kit_id === kitId && l.piece_id !== pieceId && l.quantity > 0);
  if (others.length === 0) return [];

  const storeIds = Array.from(new Set(quantities.map((q) => q.store_id)));
  const kitPerStore = sourceQuantityPerStore("kit", kitId, others, quantities, storeIds);

  const current = new Map<string, number>();
  for (const q of quantities) {
    if (q.piece_id === pieceId) current.set(q.store_id, Math.max(0, Number(q.quantity) || 0));
  }

  const changes: MatrixImportChange[] = [];
  for (const [storeId, kits] of kitPerStore) {
    const needed = kits * qtyPerKit;
    const now = current.get(storeId) ?? 0;
    const next = pieceIsShared ? now + needed : Math.max(now, needed);
    if (next > now) changes.push({ storeId, pieceId, quantity: next });
  }
  return changes;
}
