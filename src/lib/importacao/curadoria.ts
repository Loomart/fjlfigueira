import { parse } from "csv-parse/sync";

/**
 * Ficheiro opcional com correções feitas à mão sobre a exportação:
 * nome legível, categoria, subcategoria, marca e se vai para o site.
 * Colunas: codigo, nome, categoria, subcategoria, marca, venda_online (Sim/Não).
 * Células vazias mantêm o valor que veio da exportação.
 */
export interface Curadoria {
  nome?: string;
  categoria?: string;
  subcategoria?: string;
  marca?: string;
  vendaOnline?: boolean;
}

function vazioParaUndefined(valor: string | undefined): string | undefined {
  const limpo = valor?.trim();
  return limpo ? limpo : undefined;
}

export function lerCuradoria(conteudo: string): Map<string, Curadoria> {
  const registos: Record<string, string>[] = parse(conteudo, {
    columns: (cabecalho: string[]) => cabecalho.map((c) => c.trim().toLowerCase()),
    bom: true,
    skip_empty_lines: true,
  });

  const mapa = new Map<string, Curadoria>();
  for (const r of registos) {
    const codigo = vazioParaUndefined(r["codigo"]);
    if (!codigo) continue;
    const venda = vazioParaUndefined(r["venda_online"])?.toLowerCase();
    mapa.set(codigo, {
      nome: vazioParaUndefined(r["nome"]),
      categoria: vazioParaUndefined(r["categoria"]),
      subcategoria: vazioParaUndefined(r["subcategoria"]),
      marca: vazioParaUndefined(r["marca"]),
      vendaOnline: venda === undefined ? undefined : venda === "sim",
    });
  }
  return mapa;
}
