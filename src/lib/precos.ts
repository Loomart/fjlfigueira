/** Converte um preço em texto ("36.85" ou "36,85") para cêntimos. */
export function paraCentimos(valor: string): number {
  const limpo = valor.trim().replace(",", ".");
  if (limpo === "") return 0;
  const numero = Number(limpo);
  if (!Number.isFinite(numero)) {
    throw new Error(`Preço inválido: "${valor}"`);
  }
  return Math.round(numero * 100);
}

/** Preço final com IVA, em cêntimos, arredondado ao cêntimo. */
export function precoComIvaCentimos(semIvaCentimos: number, taxaIva: number): number {
  return Math.round((semIvaCentimos * (100 + taxaIva)) / 100);
}

const formatoEuro = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });

export function formatarEuros(centimos: number): string {
  return formatoEuro.format(centimos / 100);
}
