import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { artigos, categorias } from "@/db/schema";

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

/** Artigos visíveis no site, filtrados por categoria (inclui as subcategorias). */
export async function listarArtigos(db: Db, opcoes: { categoria?: string; ordenacao: Ordenacao }) {
  const condicoes = [eq(artigos.visivelOnline, true), eq(artigos.ativo, true)];

  if (opcoes.categoria) {
    const [principal] = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(eq(categorias.slug, opcoes.categoria))
      .limit(1);
    if (!principal) return [];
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

  return db
    .select({
      codigo: artigos.codigo,
      nome: artigos.nome,
      marca: artigos.marca,
      precoSemIvaCentimos: artigos.precoSemIvaCentimos,
      taxaIva: artigos.taxaIva,
      stock: artigos.stock,
      categoria: categorias.nome,
    })
    .from(artigos)
    .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
    .where(and(...condicoes))
    .orderBy(...ordem(opcoes.ordenacao));
}
