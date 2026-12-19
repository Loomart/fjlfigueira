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
/** Faixas de preço (com IVA, em cêntimos) para os filtros do catálogo. */
export const FAIXAS_PRECO = [
  { id: "ate5", texto: "Até 5 €", min: 0, max: 500 },
  { id: "5a20", texto: "5 € a 20 €", min: 500, max: 2000 },
  { id: "20a100", texto: "20 € a 100 €", min: 2000, max: 10000 },
  { id: "100a500", texto: "100 € a 500 €", min: 10000, max: 50000 },
  { id: "mais500", texto: "Mais de 500 €", min: 50000, max: null },
] as const;

export type FaixaPreco = (typeof FAIXAS_PRECO)[number]["id"];

export function lerFaixaPreco(valor: string | undefined): FaixaPreco | undefined {
  return FAIXAS_PRECO.find((f) => f.id === valor)?.id;
}

/** Preço com IVA calculado na base de dados, com o mesmo arredondamento de precoComIvaCentimos. */
const precoComIvaSql = sql<number>`round(${artigos.precoSemIvaCentimos} * (100 + ${artigos.taxaIva}) / 100.0)`;

export type OpcoesCatalogo = {
  categoria?: string;
  ordenacao: Ordenacao;
  q?: string;
  pagina?: number;
  porPagina?: number;
  preco?: FaixaPreco;
  emStock?: boolean;
  marca?: string;
  excluirCodigo?: string;
};

/** Condições comuns (categoria e pesquisa). Devolve null se a categoria não existir. */
async function condicoesBase(db: Db, opcoes: OpcoesCatalogo): Promise<SQL[] | null> {
  const condicoes: SQL[] = [eq(artigos.visivelOnline, true), eq(artigos.ativo, true)];

  if (opcoes.categoria) {
    const [principal] = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(eq(categorias.slug, opcoes.categoria))
      .limit(1);
    if (!principal) return null;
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
  if (opcoes.excluirCodigo) condicoes.push(sql`${artigos.codigo} <> ${opcoes.excluirCodigo}`);
  return condicoes;
}

export async function listarArtigos(db: Db, opcoes: OpcoesCatalogo) {
  const base = await condicoesBase(db, opcoes);
  if (!base) return { artigos: [], total: 0 };
  const condicoes = [...base];

  const faixa = FAIXAS_PRECO.find((f) => f.id === opcoes.preco);
  if (faixa) {
    condicoes.push(sql`${precoComIvaSql} >= ${faixa.min}`);
    if (faixa.max !== null) condicoes.push(sql`${precoComIvaSql} < ${faixa.max}`);
  }
  if (opcoes.emStock) condicoes.push(sql`${artigos.stock} > 0`);
  if (opcoes.marca) condicoes.push(eq(artigos.marca, opcoes.marca));

  const porPagina = opcoes.porPagina ?? ARTIGOS_POR_PAGINA;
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
        categoriaSlug: categorias.slug,
        foto: fotoPrincipal,
      })
      .from(artigos)
      .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
      .where(onde)
      .orderBy(...ordem(opcoes.ordenacao))
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
    db.select({ total: sql<number>`count(*)::int` }).from(artigos).where(onde),
  ]);
  return { artigos: lista, total };
}

/** Marcas dos artigos da categoria ou pesquisa atual, com quantos artigos têm (para os filtros). */
export async function listarMarcas(db: Db, opcoes: OpcoesCatalogo) {
  const base = await condicoesBase(db, opcoes);
  if (!base) return [];
  return db
    .select({ marca: sql<string>`${artigos.marca}`, n: sql<number>`count(*)::int` })
    .from(artigos)
    .where(and(...base, sql`${artigos.marca} is not null and ${artigos.marca} <> ''`))
    .groupBy(artigos.marca)
    .orderBy(asc(artigos.marca))
    .limit(30);
}
