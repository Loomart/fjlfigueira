/**
 * Carrinho guardado num cookie, só com códigos e quantidades. Preços e stock
 * são sempre recalculados no servidor a partir da base de dados.
 */
export interface LinhaCarrinho {
  codigo: string;
  quantidade: number;
}

export const COOKIE_CARRINHO = "carrinho";
export const MAX_QUANTIDADE = 999;
const MAX_LINHAS = 100;

export function lerCarrinho(valor: string | undefined): LinhaCarrinho[] {
  if (!valor) return [];
  try {
    const dados: unknown = JSON.parse(valor);
    if (!Array.isArray(dados)) return [];
    const linhas: LinhaCarrinho[] = [];
    for (const item of dados) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as LinhaCarrinho).codigo === "string" &&
        Number.isInteger((item as LinhaCarrinho).quantidade) &&
        (item as LinhaCarrinho).quantidade > 0
      ) {
        linhas.push({
          codigo: (item as LinhaCarrinho).codigo.slice(0, 64),
          quantidade: Math.min((item as LinhaCarrinho).quantidade, MAX_QUANTIDADE),
        });
      }
    }
    return linhas.slice(0, MAX_LINHAS);
  } catch {
    return [];
  }
}

export function escreverCarrinho(linhas: LinhaCarrinho[]): string {
  return JSON.stringify(linhas.slice(0, MAX_LINHAS));
}

export function adicionar(linhas: LinhaCarrinho[], codigo: string, quantidade: number): LinhaCarrinho[] {
  const existente = linhas.find((l) => l.codigo === codigo);
  if (existente) {
    return linhas.map((l) =>
      l.codigo === codigo ? { ...l, quantidade: Math.min(l.quantidade + quantidade, MAX_QUANTIDADE) } : l,
    );
  }
  return [...linhas, { codigo, quantidade: Math.min(quantidade, MAX_QUANTIDADE) }];
}

export function alterarQuantidade(linhas: LinhaCarrinho[], codigo: string, quantidade: number): LinhaCarrinho[] {
  if (quantidade <= 0) return linhas.filter((l) => l.codigo !== codigo);
  return linhas.map((l) => (l.codigo === codigo ? { ...l, quantidade: Math.min(quantidade, MAX_QUANTIDADE) } : l));
}
