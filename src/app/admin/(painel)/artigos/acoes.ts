"use server";

import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { artigos, fotos } from "@/db/schema";
import { apagarImagem, guardarImagem } from "@/lib/armazenamento";
import { exigirAcesso, registar } from "@/lib/auth/sessao";
import { caixa, campo, mensagemDeErro, voltar } from "@/lib/formularios";
import { paraCentimos } from "@/lib/precos";
import { TAXAS_IVA } from "@/lib/rotulos";
import { movimentarStock } from "@/lib/vendas";

function lerDadosArtigo(dados: FormData) {
  const nome = campo(dados, "nome", 200);
  if (!nome) throw new Error("O nome é obrigatório.");
  const preco = paraCentimos(campo(dados, "preco", 20) || "0");
  if (preco < 0) throw new Error("O preço não pode ser negativo.");
  const taxaIva = Number(campo(dados, "taxaIva", 3));
  if (!(TAXAS_IVA as readonly number[]).includes(taxaIva)) throw new Error("Taxa de IVA inválida.");
  const categoria = campo(dados, "categoriaId", 10);
  return {
    nome,
    descricao: campo(dados, "descricao", 5000) || null,
    marca: campo(dados, "marca", 100) || null,
    categoriaId: categoria ? Number(categoria) : null,
    precoSemIvaCentimos: preco,
    taxaIva,
    unidade: campo(dados, "unidade", 10) || "UN",
    codigoBarras: campo(dados, "codigoBarras", 50) || null,
    visivelOnline: caixa(dados, "visivelOnline"),
    ativo: caixa(dados, "ativo"),
  };
}

function quantidade(dados: FormData, nome: string): number {
  const valor = Number(campo(dados, nome, 20).replace(",", "."));
  if (!Number.isFinite(valor)) throw new Error("Quantidade inválida.");
  return Math.round(valor * 1000) / 1000;
}

export async function guardarArtigo(id: number, dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  const caminho = `/admin/artigos/${id}`;
  try {
    const valores = lerDadosArtigo(dados);
    await obterDb()
      .update(artigos)
      .set({ ...valores, motivoForaDoSite: valores.visivelOnline ? null : "Retirado no painel", atualizadoEm: new Date() })
      .where(eq(artigos.id, id));
    await registar(admin, "artigo alterado", `${id}: ${valores.nome}`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(caminho, { ok: "Artigo guardado." });
}

export async function criarArtigo(dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  let id = 0;
  try {
    const codigo = campo(dados, "codigo", 64).toUpperCase();
    if (!/^[A-Z0-9._-]+$/.test(codigo)) {
      throw new Error("Indique o código do artigo (o mesmo do programa de faturação), só com letras, números, ponto ou traço.");
    }
    const valores = lerDadosArtigo(dados);
    const [criado] = await obterDb()
      .insert(artigos)
      .values({ ...valores, codigo, descricaoOriginal: valores.nome })
      .returning({ id: artigos.id });
    id = criado.id;
    await registar(admin, "artigo criado", `${codigo}: ${valores.nome}`);
  } catch (erro) {
    const texto = mensagemDeErro(erro);
    voltar("/admin/artigos/novo", { erro: texto.includes("unique") ? "Já existe um artigo com esse código." : texto });
  }
  redirect(`/admin/artigos/${id}?ok=${encodeURIComponent("Artigo criado. Registe uma entrada de stock se já o tiver em loja.")}`);
}

export async function entradaStock(id: number, dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  const caminho = `/admin/artigos/${id}`;
  try {
    const qtd = quantidade(dados, "quantidade");
    if (qtd <= 0) throw new Error("A quantidade da entrada tem de ser maior que zero.");
    const referencia = campo(dados, "referencia", 200) || null;
    await obterDb().transaction((tx) => movimentarStock(tx, id, "entrada", qtd, referencia));
    await registar(admin, "entrada de stock", `${id}: +${qtd}${referencia ? ` (${referencia})` : ""}`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(caminho, { ok: "Entrada registada." });
}

/** Acerto após contagem: indica-se o stock real e regista-se a diferença. */
export async function acertoStock(id: number, dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  const caminho = `/admin/artigos/${id}`;
  try {
    const contado = quantidade(dados, "contado");
    const motivo = campo(dados, "motivo", 200);
    if (!motivo) throw new Error("Indique o motivo do acerto (ex.: contagem, artigo partido).");
    const db = obterDb();
    const diferenca = await db.transaction(async (tx) => {
      const [a] = await tx.select({ stock: artigos.stock }).from(artigos).where(eq(artigos.id, id)).for("update");
      if (!a) throw new Error("Artigo não encontrado.");
      const delta = Math.round((contado - Number(a.stock)) * 1000) / 1000;
      if (delta !== 0) await movimentarStock(tx, id, "acerto", delta, motivo);
      return delta;
    });
    await registar(admin, "acerto de stock", `${id}: ${diferenca >= 0 ? "+" : ""}${diferenca} (${motivo})`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(caminho, { ok: "Stock acertado." });
}

export async function carregarFotos(id: number, dados: FormData) {
  const admin = await exigirAcesso("catalogo");
  const caminho = `/admin/artigos/${id}`;
  try {
    const ficheiros = dados.getAll("fotos").filter((f): f is File => f instanceof File && f.size > 0);
    if (ficheiros.length === 0) throw new Error("Escolha pelo menos uma imagem.");
    const db = obterDb();
    const [{ maior }] = await db
      .select({ maior: sql<number>`coalesce(max(${fotos.ordem}), -1)::int` })
      .from(fotos)
      .where(eq(fotos.artigoId, id));
    let ordem = maior;
    for (const f of ficheiros) {
      const ficheiro = await guardarImagem(f);
      ordem += 1;
      await db.insert(fotos).values({ artigoId: id, ficheiro, ordem });
    }
    await registar(admin, "fotos carregadas", `${id}: ${ficheiros.length}`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/", "layout");
  voltar(caminho, { ok: "Fotos carregadas." });
}

export async function apagarFoto(artigoId: number, fotoId: number) {
  const admin = await exigirAcesso("catalogo");
  const db = obterDb();
  const [foto] = await db
    .delete(fotos)
    .where(and(eq(fotos.id, fotoId), eq(fotos.artigoId, artigoId)))
    .returning();
  if (foto) {
    await apagarImagem(foto.ficheiro);
    await registar(admin, "foto apagada", `${artigoId}`);
  }
  revalidatePath("/", "layout");
  voltar(`/admin/artigos/${artigoId}`, { ok: "Foto apagada." });
}

/** Passa a foto para primeiro lugar (é a que aparece no catálogo). */
export async function fotoPrincipal(artigoId: number, fotoId: number) {
  await exigirAcesso("catalogo");
  const db = obterDb();
  const lista = await db.select().from(fotos).where(eq(fotos.artigoId, artigoId)).orderBy(asc(fotos.ordem), asc(fotos.id));
  const nova = [lista.find((f) => f.id === fotoId), ...lista.filter((f) => f.id !== fotoId)].filter(Boolean);
  await db.transaction(async (tx) => {
    for (const [i, f] of nova.entries()) {
      await tx.update(fotos).set({ ordem: i }).where(eq(fotos.id, f!.id));
    }
  });
  revalidatePath("/", "layout");
  voltar(`/admin/artigos/${artigoId}`, { ok: "Foto principal alterada." });
}
