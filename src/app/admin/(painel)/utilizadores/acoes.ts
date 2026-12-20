"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { obterDb } from "@/db";
import { sessoes, utilizadores } from "@/db/schema";
import { dadosAcesso, gerarPalavraPasseProvisoria, type DadosAcesso } from "@/lib/auth/contas";
import { criarHash } from "@/lib/auth/palavra-passe";
import { ePerfil, NOMES_PERFIS, problemaNaMudanca } from "@/lib/auth/perfis";
import { exigirAcesso, registar } from "@/lib/auth/sessao";
import { gerarSegredo } from "@/lib/auth/totp";
import { eContaDemo } from "@/lib/demo";
import { caixa, campo, mensagemDeErro, voltar } from "@/lib/formularios";
import { emailValido } from "@/lib/validacao";

const CAMINHO = "/admin/utilizadores";

export type ResultadoAcesso = { erro: string } | { dados: DadosAcesso } | null;

async function administradoresAtivos(): Promise<number> {
  const [{ n }] = await obterDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(utilizadores)
    .where(and(eq(utilizadores.perfil, "administrador"), eq(utilizadores.ativo, true)));
  return n;
}

/** Cria uma conta com palavra-passe provisória e segredo de dois passos, mostrados uma única vez. */
export async function criarUtilizador(_anterior: ResultadoAcesso, dados: FormData): Promise<ResultadoAcesso> {
  const admin = await exigirAcesso("utilizadores");
  const nome = campo(dados, "nome", 100);
  const email = campo(dados, "email", 200).toLowerCase();
  const perfil = campo(dados, "perfil", 20);
  if (!nome) return { erro: "Escreva o nome da pessoa." };
  if (!emailValido(email)) return { erro: "O email não parece válido." };
  if (!ePerfil(perfil)) return { erro: "Escolha um perfil." };

  const db = obterDb();
  const [existente] = await db.select({ id: utilizadores.id }).from(utilizadores).where(eq(utilizadores.email, email));
  if (existente) return { erro: "Já existe uma conta com esse email. Para dar novo acesso, use «Repor acesso»." };

  const palavraPasse = gerarPalavraPasseProvisoria();
  const segredo = gerarSegredo();
  try {
    await db.insert(utilizadores).values({
      nome,
      email,
      perfil,
      hashPalavraPasse: await criarHash(palavraPasse),
      segredoTotp: segredo,
      ultimoPassoTotp: 0,
      ativo: true,
    });
    await registar(admin, "utilizador criado", `${email} (${NOMES_PERFIS[perfil]})`);
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }
  revalidatePath(CAMINHO);
  return { dados: await dadosAcesso(nome, email, palavraPasse, segredo) };
}

/**
 * Nova palavra-passe provisória e novo segredo de dois passos (por exemplo,
 * quando a pessoa esqueceu a palavra-passe ou perdeu o telemóvel). Termina as sessões abertas.
 */
export async function reporAcesso(id: number): Promise<ResultadoAcesso> {
  const admin = await exigirAcesso("utilizadores");
  const db = obterDb();
  const [conta] = await db.select().from(utilizadores).where(eq(utilizadores.id, id));
  if (!conta) return { erro: "Conta não encontrada." };
  if (eContaDemo(conta.email)) return { erro: "Na demonstração, as contas de exemplo não podem ser alteradas." };

  const palavraPasse = gerarPalavraPasseProvisoria();
  const segredo = gerarSegredo();
  await db.transaction(async (tx) => {
    await tx
      .update(utilizadores)
      .set({ hashPalavraPasse: await criarHash(palavraPasse), segredoTotp: segredo, ultimoPassoTotp: 0 })
      .where(eq(utilizadores.id, id));
    await tx.delete(sessoes).where(eq(sessoes.utilizadorId, id));
  });
  await registar(admin, "acesso reposto", conta.email);
  return { dados: await dadosAcesso(conta.nome, conta.email, palavraPasse, segredo) };
}

/** Muda o nome, o perfil ou se a conta está ativa. */
export async function guardarUtilizador(id: number, dados: FormData) {
  const admin = await exigirAcesso("utilizadores");
  try {
    const db = obterDb();
    const [conta] = await db.select().from(utilizadores).where(eq(utilizadores.id, id));
    if (!conta) throw new Error("Conta não encontrada.");
    if (eContaDemo(conta.email)) throw new Error("Na demonstração, as contas de exemplo não podem ser alteradas.");
    const nome = campo(dados, "nome", 100);
    const perfil = campo(dados, "perfil", 20);
    const ativo = caixa(dados, "ativo");
    if (!nome) throw new Error("O nome é obrigatório.");
    if (!ePerfil(perfil)) throw new Error("Perfil inválido.");

    const problema = problemaNaMudanca({
      propriaConta: conta.id === admin.id,
      perfilAtual: conta.perfil,
      ativoAtual: conta.ativo,
      novoPerfil: perfil,
      novoAtivo: ativo,
      administradoresAtivos: await administradoresAtivos(),
    });
    if (problema) throw new Error(problema);

    await db.transaction(async (tx) => {
      await tx.update(utilizadores).set({ nome, perfil, ativo }).where(eq(utilizadores.id, id));
      // Conta desativada: sai logo de todos os computadores.
      if (!ativo) await tx.delete(sessoes).where(eq(sessoes.utilizadorId, id));
    });
    const mudancas = [
      conta.perfil !== perfil ? `perfil ${NOMES_PERFIS[conta.perfil]} → ${NOMES_PERFIS[perfil]}` : null,
      conta.ativo !== ativo ? (ativo ? "reativada" : "desativada") : null,
      conta.nome !== nome ? `nome ${nome}` : null,
    ].filter(Boolean);
    if (mudancas.length > 0) await registar(admin, "utilizador alterado", `${conta.email}: ${mudancas.join(", ")}`);
  } catch (erro) {
    voltar(CAMINHO, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/admin", "layout");
  voltar(CAMINHO, { ok: "Conta guardada." });
}
