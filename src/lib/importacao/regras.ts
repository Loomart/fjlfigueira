import { normalizar } from "../texto";
import type { ArtigoExportado } from "./facturama";

/**
 * Palavras que indicam serviços, alugueres ou trabalhos por medida,
 * que não se vendem como artigo no site.
 */
const PALAVRAS_SERVICO = ["ALUGUER", "REPARACAO", "ASSISTENCIA", "COMISSOES", "SERVICO"];

export interface DecisaoSite {
  visivel: boolean;
  motivo: string | null;
}

/**
 * Decide se um artigo vai para o site. Regra do dono da loja: vão todos os
 * artigos vendáveis; ficam de fora serviços, bens da empresa, inativos e
 * artigos sem preço.
 */
export function decidirVisibilidade(artigo: ArtigoExportado): DecisaoSite {
  if (artigo.tipo === "servico") return { visivel: false, motivo: "Serviço" };
  if (artigo.tipo === "outro") return { visivel: false, motivo: "Bem da empresa, não é para venda" };
  if (!artigo.ativo) return { visivel: false, motivo: "Artigo inativo" };
  if (artigo.precoSemIvaCentimos <= 0) return { visivel: false, motivo: "Sem preço" };
  const descricao = normalizar(artigo.descricao);
  if (PALAVRAS_SERVICO.some((p) => descricao.includes(p))) {
    return { visivel: false, motivo: "Serviço, aluguer ou trabalho por medida" };
  }
  return { visivel: true, motivo: null };
}
