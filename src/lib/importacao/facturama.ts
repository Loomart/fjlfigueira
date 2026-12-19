import { parse } from "csv-parse/sync";
import { z } from "zod";
import { paraCentimos } from "../precos";

/**
 * Leitura da exportação de artigos do programa de faturação (CSV com cabeçalho).
 * Só se leem as colunas necessárias; colunas internas como "Observações" ou
 * "Criado Por" são ignoradas e nunca chegam à base de dados da loja.
 */
const linhaExportacao = z.object({
  "Código": z.string().trim().min(1, "Código em falta"),
  "Estado": z.string().trim(),
  "Tipo": z.string().trim(),
  "Descrição": z.string().trim().min(1, "Descrição em falta"),
  "Preço": z.string(),
  "Unidade": z.string().trim(),
  "IVA": z.string().trim(),
  "Isenção de IVA": z.string().trim().optional().default(""),
  "Código de Barras": z.string().trim().optional().default(""),
  "Existências": z.string().optional().default("0"),
});

export type TipoArtigo = "produto" | "servico" | "outro";

export interface ArtigoExportado {
  codigo: string;
  ativo: boolean;
  tipo: TipoArtigo;
  descricao: string;
  precoSemIvaCentimos: number;
  taxaIva: number;
  unidade: string;
  codigoBarras: string | null;
  existencias: number;
}

export interface ErroDeLinha {
  linha: number;
  mensagem: string;
}

/** Taxas de IVA de Portugal continental, pelos códigos usados na exportação. */
const TAXAS_IVA: Record<string, number> = {
  NOR: 23,
  INT: 13,
  RED: 6,
  ISE: 0,
};

export function taxaIva(codigo: string, isencao: string): number {
  if (isencao.trim() !== "") return 0;
  const taxa = TAXAS_IVA[codigo.trim().toUpperCase()];
  if (taxa === undefined) {
    throw new Error(`Código de IVA desconhecido: "${codigo}"`);
  }
  return taxa;
}

function tipoArtigo(codigo: string): TipoArtigo {
  switch (codigo.trim().toUpperCase()) {
    case "P":
      return "produto";
    case "S":
      return "servico";
    default:
      return "outro";
  }
}

export function lerExportacao(conteudo: string): {
  artigos: ArtigoExportado[];
  erros: ErroDeLinha[];
} {
  const registos: Record<string, string>[] = parse(conteudo, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: false,
  });

  const artigos: ArtigoExportado[] = [];
  const erros: ErroDeLinha[] = [];

  registos.forEach((registo, indice) => {
    // +2: a linha 1 é o cabeçalho e as linhas contam a partir de 1.
    const linha = indice + 2;
    const resultado = linhaExportacao.safeParse(registo);
    if (!resultado.success) {
      erros.push({ linha, mensagem: resultado.error.issues.map((i) => i.message).join("; ") });
      return;
    }
    const r = resultado.data;
    try {
      artigos.push({
        codigo: r["Código"],
        ativo: r["Estado"].toLowerCase() === "ativo",
        tipo: tipoArtigo(r["Tipo"]),
        descricao: r["Descrição"],
        precoSemIvaCentimos: paraCentimos(r["Preço"]),
        taxaIva: taxaIva(r["IVA"], r["Isenção de IVA"]),
        unidade: r["Unidade"] || "UN",
        codigoBarras: r["Código de Barras"] || null,
        existencias: Number(r["Existências"].replace(",", ".")) || 0,
      });
    } catch (erro) {
      erros.push({ linha, mensagem: (erro as Error).message });
    }
  });

  return { artigos, erros };
}
