export type EstadoStock = "disponivel" | "poucas_unidades" | "sob_encomenda";

/** Limite a partir do qual se mostra "poucas unidades". */
export const LIMITE_POUCAS_UNIDADES = 5;

/** Sem stock, o artigo continua à venda como "sob encomenda". */
export function estadoStock(stock: number): EstadoStock {
  if (stock <= 0) return "sob_encomenda";
  if (stock <= LIMITE_POUCAS_UNIDADES) return "poucas_unidades";
  return "disponivel";
}

export const textoEstadoStock: Record<EstadoStock, string> = {
  disponivel: "Disponível",
  poucas_unidades: "Poucas unidades",
  sob_encomenda: "Sob encomenda",
};
