import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { artigos, categorias, fotos } from "@/db/schema";

export const ORDENACOES = {
  relevancia: "Nome (A-Z)",
  preco_asc: "Preço: mais baixo primeiro",
  preco_desc: "Preço: mais alto primeiro",
  novidades: "Novidades",
  disponibilidade: "Disponibilidade",
} as const;

export type Ordenacao = keyof typeof ORDENACOES;

export function lerOrdenacao(valor: string | undefined): Ordenacao {
  return valor && valor in ORDENACOES ? (valor as Ordenacao) : "relevancia";
}

function ordem(ordenacao: Ordenacao) {
  switch (ordenacao) {
    case "preco_asc":
      return [asc(artigos.precoSemIvaCentimos), asc(artigos.nome)];
    case "preco_desc":
      return [desc(artigos.precoSemIvaCentimos), asc(artigos.nome)];
    case "novidades":
      return [desc(artigos.criadoEm), asc(artigos.nome)];
    case "disponibilidade":
      return [desc(sql`${artigos.stock} > 0`), asc(artigos.nome)];
    default:
      return [asc(artigos.nome)];
  }
}

export async function listarCategoriasPrincipais(db: Db) {
  return db
    .select({ nome: categorias.nome, slug: categorias.slug })
    .from(categorias)
    .where(sql`${categorias.paiId} is null`)
    .orderBy(asc(categorias.ordem), asc(categorias.nome));
}

/** Categorias principais com as respetivas subcategorias (para a página inicial). */
export async function listarArvoreCategorias(db: Db) {
  const todas = await db
    .select({ id: categorias.id, nome: categorias.nome, slug: categorias.slug, paiId: categorias.paiId })
    .from(categorias)
    .orderBy(asc(categorias.ordem), asc(categorias.nome));
  return todas
    .filter((c) => c.paiId === null)
    .map((p) => ({
      nome: p.nome,
      slug: p.slug,
      filhas: todas.filter((f) => f.paiId === p.id).map((f) => ({ nome: f.nome, slug: f.slug })),
    }));
}

/** Categoria escolhida no catálogo, com a categoria-mãe e as subcategorias (para navegar). */
export async function obterCategoria(db: Db, slug: string) {
  const [categoria] = await db
    .select({ id: categorias.id, nome: categorias.nome, slug: categorias.slug, paiId: categorias.paiId })
    .from(categorias)
    .where(eq(categorias.slug, slug))
    .limit(1);
  if (!categoria) return null;
  const idPrincipal = categoria.paiId ?? categoria.id;
  const [pai, filhas] = await Promise.all([
    categoria.paiId
      ? db
          .select({ nome: categorias.nome, slug: categorias.slug })
          .from(categorias)
          .where(eq(categorias.id, categoria.paiId))
          .limit(1)
          .then((l) => l[0] ?? null)
      : Promise.resolve(null),
    db
      .select({ nome: categorias.nome, slug: categorias.slug })
      .from(categorias)
      .where(eq(categorias.paiId, idPrincipal))
      .orderBy(asc(categorias.ordem), asc(categorias.nome)),
  ]);
  return { nome: categoria.nome, slug: categoria.slug, pai, filhas };
}

export const ARTIGOS_POR_PAGINA = 48;

/** Primeira foto do artigo (a principal), ou null. */
export const fotoPrincipal = sql<string | null>`(select ${fotos.ficheiro} from ${fotos} where ${fotos.artigoId} = ${artigos.id} order by ${fotos.ordem}, ${fotos.id} limit 1)`;

/** Termo de pesquisa para ILIKE, sem caracteres especiais. */
function termo(q: string): string {
  return `%${q.replace(/[%_\\]/g, "").trim()}%`;
}

/** Artigos visíveis no site, filtrados por categoria (inclui as subcategorias) e pesquisa, por páginas. */
export async function listarArtigos(
  db: Db,
  opcoes: { categoria?: string; ordenacao: Ordenacao; q?: string; pagina?: number },
) {
  const condicoes: SQL[] = [eq(artigos.visivelOnline, true), eq(artigos.ativo, true)];

  if (opcoes.categoria) {
    const [principal] = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(eq(categorias.slug, opcoes.categoria))
      .limit(1);
    if (!principal) return { artigos: [], total: 0 };
    const filhas = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(or(eq(categorias.id, principal.id), eq(categorias.paiId, principal.id)));
    condicoes.push(
      inArray(
        artigos.categoriaId,
        filhas.map((c) => c.id),
      ),
    );
  }

  const q = opcoes.q?.trim();
  if (q) {
    // Cada palavra tem de aparecer no nome, na marca, no código ou na descrição.
    for (const palavra of q.split(/\s+/).slice(0, 6)) {
      const t = termo(palavra);
      condicoes.push(or(ilike(artigos.nome, t), ilike(artigos.marca, t), ilike(artigos.codigo, t), ilike(artigos.descricao, t))!);
    }
  }

  const pagina = Math.max(1, opcoes.pagina ?? 1);
  const onde = and(...condicoes);
  const [lista, [{ total }]] = await Promise.all([
    db
      .select({
        codigo: artigos.codigo,
        nome: artigos.nome,
        marca: artigos.marca,
        precoSemIvaCentimos: artigos.precoSemIvaCentimos,
        taxaIva: artigos.taxaIva,
        stock: artigos.stock,
        categoria: categorias.nome,
        foto: fotoPrincipal,
      })
      .from(artigos)
      .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
      .where(onde)
      .orderBy(...ordem(opcoes.ordenacao))
      .limit(ARTIGOS_POR_PAGINA)
      .offset((pagina - 1) * ARTIGOS_POR_PAGINA),
    db.select({ total: sql<number>`count(*)::int` }).from(artigos).where(onde),
  ]);
  return { artigos: lista, total };
}
