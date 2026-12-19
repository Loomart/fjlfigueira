"use server";

import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { obterDb } from "@/db";
import { artigos } from "@/db/schema";
import {
  adicionar,
  alterarQuantidade,
  COOKIE_CARRINHO,
  escreverCarrinho,
  lerCarrinho,
  MAX_QUANTIDADE,
  type LinhaCarrinho,
} from "@/lib/carrinho";
import { inteiro, voltar } from "@/lib/formularios";

async function gravar(linhas: LinhaCarrinho[]) {
  (await cookies()).set(COOKIE_CARRINHO, escreverCarrinho(linhas), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 3600,
  });
}

async function atuais() {
  return lerCarrinho((await cookies()).get(COOKIE_CARRINHO)?.value);
}

export async function adicionarAoCarrinho(codigo: string, dados: FormData) {
  const quantidade = Math.min(MAX_QUANTIDADE, Math.max(1, inteiro(dados, "quantidade") ?? 1));
  const [artigo] = await obterDb()
    .select({ codigo: artigos.codigo, nome: artigos.nome })
    .from(artigos)
    .where(and(eq(artigos.codigo, codigo), eq(artigos.visivelOnline, true), eq(artigos.ativo, true)))
    .limit(1);
  if (!artigo) voltar("/carrinho", { erro: "Este artigo já não está à venda." });
  await gravar(adicionar(await atuais(), artigo.codigo, quantidade));
  voltar("/carrinho", { ok: `${artigo.nome} foi adicionado ao carrinho.` });
}

/** "Comprar agora": junta o artigo ao carrinho e segue logo para finalizar a compra. */
export async function comprarAgora(codigo: string, dados: FormData) {
  const quantidade = Math.min(MAX_QUANTIDADE, Math.max(1, inteiro(dados, "quantidade") ?? 1));
  const [artigo] = await obterDb()
    .select({ codigo: artigos.codigo })
    .from(artigos)
    .where(and(eq(artigos.codigo, codigo), eq(artigos.visivelOnline, true), eq(artigos.ativo, true)))
    .limit(1);
  if (!artigo) voltar("/carrinho", { erro: "Este artigo já não está à venda." });
  await gravar(adicionar(await atuais(), artigo.codigo, quantidade));
  voltar("/checkout", {});
}

export async function mudarQuantidade(codigo: string, dados: FormData) {
  await gravar(alterarQuantidade(await atuais(), codigo, inteiro(dados, "quantidade") ?? 0));
  voltar("/carrinho", {});
}

export async function remover(codigo: string) {
  await gravar(alterarQuantidade(await atuais(), codigo, 0));
  voltar("/carrinho", {});
}
