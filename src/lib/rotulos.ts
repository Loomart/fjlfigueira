/** Textos para mostrar estados e métodos em português. */
export const ESTADOS_ENCOMENDA = {
  aguarda_orcamento: "A aguardar orçamento de portes",
  aguarda_pagamento: "A aguardar pagamento",
  paga: "Paga, por preparar",
  pronta_levantamento: "Pronta para levantar",
  enviada: "Enviada",
  entregue: "Entregue",
  cancelada: "Cancelada",
} as const;

export const METODOS_PAGAMENTO = {
  mbway: "MB WAY",
  cartao: "Cartão",
  multibanco: "Referência Multibanco",
  numerario: "Numerário",
  tpa: "Multibanco (terminal)",
} as const;

export const MODOS_ENTREGA = {
  levantamento: "Levantamento na loja",
  local: "Entrega local",
  transportadora: "Transportadora",
} as const;

export const TIPOS_MOVIMENTO = {
  carga_inicial: "Carga inicial",
  venda_online: "Venda online",
  venda_balcao: "Venda ao balcão",
  entrada: "Entrada de mercadoria",
  acerto: "Acerto",
} as const;

export const TAXAS_IVA = [23, 13, 6, 0] as const;

export function formatarData(data: Date | null | undefined): string {
  if (!data) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Lisbon",
  }).format(data);
}

/** Quantidade de stock sem casas decimais desnecessárias. */
export function formatarQuantidade(valor: string | number): string {
  return new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 3 }).format(Number(valor));
}
