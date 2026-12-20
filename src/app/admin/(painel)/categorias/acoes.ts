"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { obterDb } from "@/db";
import { artigos, categorias } from "@/db/schema";
import { exigirAcesso, registar } from "@/lib/auth/sessao";
import { caixa, campo, inteiro, mensagemDeErro, voltar } from "@/lib/formularios";
import { criarSlug } from "@/lib/texto";

const CAMINHO = "/admin/categorias";

export async function guardarCategoria(id: number, dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  try {
    const nome = campo(dados, "nome", 100);
    if (!nome) throw new Error("O nome é obrigatório.");
    await obterDb()
      .update(categorias)
      .set({ nome, ordem: inteiro(dados, "ordem") ?? 0, exigeOrcamentoPortes: caixa(dados, "orcamento") })
      .where(eq(categorias.id, id));
    await registar(admin, "categoria alterada", `${id}: ${nome}`);
  } catch (erro) {
    voltar(CAMINHO, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(CAMINHO, { ok: "Categoria guardada." });
}

export async function criarCategoria(dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  try {
    const nome = campo(dados, "nome", 100);
    if (!nome) throw new Error("O nome é obrigatório.");
    const paiTexto = campo(dados, "paiId", 10);
    const paiId = paiTexto ? Number(paiTexto) : null;
    const db = obterDb();
    let slug = criarSlug(nome);
    if (paiId) {
      const [pai] = await db.select().from(categorias).where(eq(categorias.id, paiId));
      if (!pai) throw new Error("Categoria principal não encontrada.");
      slug = `${pai.slug}-${slug}`;
    }
    await db.insert(categorias).values({ nome, slug, paiId });
    await registar(admin, "categoria criada", nome);
  } catch (erro) {
    const texto = mensagemDeErro(erro);
    voltar(CAMINHO, { erro: texto.includes("unique") ? "Já existe uma categoria com esse nome." : texto });
  }
  revalidatePath("/", "layout");
  voltar(CAMINHO, { ok: "Categoria criada." });
}

export async function apagarCategoria(id: number) {
  const admin = await exigirAcesso("catalogo");
  try {
    const db = obterDb();
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(artigos)
      .where(eq(artigos.categoriaId, id));
    const [{ filhas }] = await db
      .select({ filhas: sql<number>`count(*)::int` })
      .from(categorias)
      .where(eq(categorias.paiId, id));
    if (n > 0 || filhas > 0) throw new Error("Só se apaga uma categoria sem artigos e sem subcategorias.");
    await db.delete(categorias).where(eq(categorias.id, id));
    await registar(admin, "categoria apagada", String(id));
  } catch (erro) {
    voltar(CAMINHO, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(CAMINHO, { ok: "Categoria apagada." });
}
