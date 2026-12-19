/**
 * Cálculo de portes. Regras do dono da loja:
 * - levantamento na loja é sempre grátis;
 * - entrega com a carrinha própria só dentro da zona local (códigos postais configurados);
 * - transportadora para o Continente, com escalões por valor da encomenda;
 * - mobiliário (categorias marcadas) e envios para os Açores e a Madeira pedem orçamento.
 */

export type ModoEntrega = "levantamento" | "local" | "transportadora";

export interface Escalao {
  /** Valor máximo da encomenda (com IVA) para este escalão; null = sem limite. */
  ateCentimos: number | null;
  precoCentimos: number;
}

export interface ZonaPortes {
  id: number;
  nome: string;
  modo: ModoEntrega;
  codigosPostais: string;
  escaloes: Escalao[];
  gratisAPartirDeCentimos: number | null;
  prazo: string | null;
  ativa: boolean;
}

export type Regiao = "continente" | "acores" | "madeira";

/** "4000-123" ou "4000" → 4000. */
export function cp4(codigoPostal: string): number | null {
  const m = codigoPostal.trim().match(/^(\d{4})(?:\s*-\s*\d{3})?$/);
  return m ? Number(m[1]) : null;
}

export function codigoPostalValido(codigoPostal: string): boolean {
  return /^\d{4}-\d{3}$/.test(codigoPostal.trim());
}

/** Madeira: 9000–9499 · Açores: 9500–9999 · resto: Continente. */
export function regiao(codigoPostal: string): Regiao | null {
  const n = cp4(codigoPostal);
  if (n === null || n < 1000) return null;
  if (n >= 9500) return "acores";
  if (n >= 9000) return "madeira";
  return "continente";
}

/** Lê "1000-1999, 2700, 2800-2899" para uma lista de intervalos. */
export function lerIntervalos(texto: string): [number, number][] {
  return texto
    .split(/[,;\n]/)
    .map((parte) => parte.trim())
    .filter(Boolean)
    .map((parte) => {
      const m = parte.match(/^(\d{4})(?:\s*-\s*(\d{4}))?$/);
      if (!m) throw new Error(`Intervalo de códigos postais inválido: "${parte}"`);
      const inicio = Number(m[1]);
      const fim = m[2] ? Number(m[2]) : inicio;
      return [Math.min(inicio, fim), Math.max(inicio, fim)] as [number, number];
    });
}

export function zonaCobreCodigo(zona: Pick<ZonaPortes, "codigosPostais">, codigoPostal: string): boolean {
  const n = cp4(codigoPostal);
  if (n === null) return false;
  const intervalos = lerIntervalos(zona.codigosPostais);
  if (intervalos.length === 0) return true;
  return intervalos.some(([a, b]) => n >= a && n <= b);
}

export function precoPorEscalao(zona: ZonaPortes, subtotalCentimos: number): number {
  if (zona.gratisAPartirDeCentimos !== null && subtotalCentimos >= zona.gratisAPartirDeCentimos) return 0;
  const ordenados = [...zona.escaloes].sort(
    (a, b) => (a.ateCentimos ?? Number.MAX_SAFE_INTEGER) - (b.ateCentimos ?? Number.MAX_SAFE_INTEGER),
  );
  const escalao = ordenados.find((e) => e.ateCentimos === null || subtotalCentimos <= e.ateCentimos);
  return (escalao ?? ordenados[ordenados.length - 1])?.precoCentimos ?? 0;
}

export type OpcaoEntrega =
  | { modo: ModoEntrega; disponivel: true; precoCentimos: number; prazo: string | null; nome: string }
  | { modo: ModoEntrega; disponivel: true; orcamento: true; motivo: string; nome: string }
  | { modo: ModoEntrega; disponivel: false; motivo: string; nome: string };

/** Opções de entrega para uma morada e um carrinho. */
export function opcoesEntrega(params: {
  zonas: ZonaPortes[];
  codigoPostal: string;
  subtotalCentimos: number;
  temArtigosComOrcamento: boolean;
}): OpcaoEntrega[] {
  const { zonas, codigoPostal, subtotalCentimos, temArtigosComOrcamento } = params;
  const opcoes: OpcaoEntrega[] = [
    { modo: "levantamento", disponivel: true, precoCentimos: 0, prazo: "Avisamos por email quando estiver pronta", nome: "Levantamento na loja" },
  ];
  const reg = regiao(codigoPostal);

  const local = zonas.find((z) => z.ativa && z.modo === "local" && zonaCobreCodigo(z, codigoPostal));
  if (local) {
    opcoes.push({
      modo: "local",
      disponivel: true,
      precoCentimos: precoPorEscalao(local, subtotalCentimos),
      prazo: local.prazo,
      nome: local.nome,
    });
  }

  const nomeTransportadora = "Envio por transportadora";
  if (!reg) {
    opcoes.push({ modo: "transportadora", disponivel: false, motivo: "Indique um código postal válido.", nome: nomeTransportadora });
  } else if (reg !== "continente") {
    opcoes.push({
      modo: "transportadora",
      disponivel: true,
      orcamento: true,
      motivo: `Envios para ${reg === "acores" ? "os Açores" : "a Madeira"} têm orçamento de portes.`,
      nome: nomeTransportadora,
    });
  } else if (temArtigosComOrcamento) {
    opcoes.push({
      modo: "transportadora",
      disponivel: true,
      orcamento: true,
      motivo: "O mobiliário tem orçamento de portes. Enviamos o valor por email antes de pagar.",
      nome: nomeTransportadora,
    });
  } else {
    const zona = zonas.find((z) => z.ativa && z.modo === "transportadora" && zonaCobreCodigo(z, codigoPostal));
    if (zona) {
      opcoes.push({
        modo: "transportadora",
        disponivel: true,
        precoCentimos: precoPorEscalao(zona, subtotalCentimos),
        prazo: zona.prazo,
        nome: zona.nome,
      });
    } else {
      opcoes.push({ modo: "transportadora", disponivel: false, motivo: "Envio ainda não configurado para esta zona.", nome: nomeTransportadora });
    }
  }
  return opcoes;
}

/**
 * Escalões escritos no painel, um por linha: "50: 4,90" (encomendas até 50 €
 * pagam 4,90 €) e "resto: 7,50" (acima do último limite).
 */
export function lerEscaloes(texto: string): Escalao[] {
  const escaloes = texto
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((linha) => {
      const m = linha.match(/^(resto|\d+(?:[.,]\d{1,2})?)\s*[:=]\s*(\d+(?:[.,]\d{1,2})?)$/i);
      if (!m) throw new Error(`Linha de escalão inválida: "${linha}". Use por exemplo "50: 4,90" ou "resto: 7,50".`);
      const centimos = (v: string) => Math.round(Number(v.replace(",", ".")) * 100);
      return {
        ateCentimos: m[1].toLowerCase() === "resto" ? null : centimos(m[1]),
        precoCentimos: centimos(m[2]),
      };
    });
  if (escaloes.length === 0) throw new Error("Indique pelo menos um escalão (ex.: \"resto: 5,00\").");
  return escaloes;
}

export function escreverEscaloes(escaloes: Escalao[]): string {
  const v = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  return [...escaloes]
    .sort((a, b) => (a.ateCentimos ?? Infinity) - (b.ateCentimos ?? Infinity))
    .map((e) => `${e.ateCentimos === null ? "resto" : v(e.ateCentimos)}: ${v(e.precoCentimos)}`)
    .join("\n");
}
