import { asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Db } from "@/db";
import { categorias } from "@/db/schema";

/** Categorias para escolher num formulário, com o nome completo ("Pai › Filha"). */
export async function opcoesCategorias(db: Db) {
  const pai = alias(categorias, "pai");
  const linhas = await db
    .select({ id: categorias.id, nome: categorias.nome, pai: pai.nome })
    .from(categorias)
    .leftJoin(pai, eq(categorias.paiId, pai.id))
    .orderBy(asc(pai.nome), asc(categorias.nome));
  return linhas
    .map((c) => ({ id: c.id, nome: c.pai ? `${c.pai} › ${c.nome}` : c.nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt"));
}
