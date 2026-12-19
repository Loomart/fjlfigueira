import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "@/db";
import { artigos, categorias, movimentosStock } from "@/db/schema";
import { criarSlug } from "../texto";
import type { Curadoria } from "./curadoria";
import type { ArtigoExportado } from "./facturama";
import { decidirVisibilidade } from "./regras";

export interface RelatorioImportacao {
  novos: number;
  jaExistiam: number;
  foraDoSite: number;
  categoriasCriadas: number;
}

type Transacao = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function obterCategoria(
  tx: Transacao,
  nome: string,
  paiId: number | null,
  slug: string,
  relatorio: RelatorioImportacao,
): Promise<number> {
  const existente = await tx
    .select({ id: categorias.id })
    .from(categorias)
    .where(and(eq(categorias.slug, slug), paiId === null ? isNull(categorias.paiId) : eq(categorias.paiId, paiId)))
    .limit(1);
  if (existente[0]) return existente[0].id;

  const [nova] = await tx.insert(categorias).values({ nome, slug, paiId }).returning({ id: categorias.id });
  relatorio.categoriasCriadas++;
  return nova.id;
}

/**
 * Carga inicial de artigos. Só cria artigos novos: um artigo que já existe
 * na loja nunca é alterado, porque depois da carga inicial é a aplicação
 * que manda nos produtos, preços e stock.
 */
export async function importarArtigos(
  db: Db,
  lista: ArtigoExportado[],
  curadoria: Map<string, Curadoria> = new Map(),
): Promise<RelatorioImportacao> {
  const relatorio: RelatorioImportacao = { novos: 0, jaExistiam: 0, foraDoSite: 0, categoriasCriadas: 0 };

  await db.transaction(async (tx) => {
    for (const artigo of lista) {
      const existente = await tx
        .select({ id: artigos.id })
        .from(artigos)
        .where(eq(artigos.codigo, artigo.codigo))
        .limit(1);
      if (existente[0]) {
        relatorio.jaExistiam++;
        continue;
      }

      const extra = curadoria.get(artigo.codigo) ?? {};
      const regra = decidirVisibilidade(artigo);
      const visivel = extra.vendaOnline ?? regra.visivel;
      const motivo = visivel ? null : (regra.motivo ?? "Retirado do site na revisão da lista");
      if (!visivel) relatorio.foraDoSite++;

      let categoriaId: number | null = null;
      if (extra.categoria) {
        const slugCategoria = criarSlug(extra.categoria);
        categoriaId = await obterCategoria(tx, extra.categoria, null, slugCategoria, relatorio);
        if (extra.subcategoria) {
          const slugSub = `${slugCategoria}-${criarSlug(extra.subcategoria)}`;
          categoriaId = await obterCategoria(tx, extra.subcategoria, categoriaId, slugSub, relatorio);
        }
      }

      const [novo] = await tx
        .insert(artigos)
        .values({
          codigo: artigo.codigo,
          nome: extra.nome ?? artigo.descricao,
          descricaoOriginal: artigo.descricao,
          marca: extra.marca ?? null,
          categoriaId,
          precoSemIvaCentimos: artigo.precoSemIvaCentimos,
          taxaIva: artigo.taxaIva,
          unidade: artigo.unidade,
          codigoBarras: artigo.codigoBarras,
          stock: String(artigo.existencias),
          visivelOnline: visivel,
          motivoForaDoSite: motivo,
          ativo: artigo.ativo,
        })
        .returning({ id: artigos.id });

      await tx.insert(movimentosStock).values({
        artigoId: novo.id,
        tipo: "carga_inicial",
        quantidade: String(artigo.existencias),
        referencia: "Exportação de artigos",
      });
      relatorio.novos++;
    }
  });

  return relatorio;
}
