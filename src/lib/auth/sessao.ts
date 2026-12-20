import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, gte, lt, ne, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { registoAlteracoes, sessoes, tentativasEntrada, utilizadores } from "@/db/schema";
import { verificarPalavraPasse } from "./palavra-passe";
import { temAcesso, type Area, type Perfil } from "./perfis";
import { verificarCodigo } from "./totp";

const COOKIE = "sessao_admin";
const DURACAO_HORAS = 12;
const MAX_FALHAS = 5;
const JANELA_FALHAS_MIN = 15;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface Administrador {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
}

/** Utilizador da sessão atual, ou null. */
export async function administradorAtual(): Promise<Administrador | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = obterDb();
  const [linha] = await db
    .select({ id: utilizadores.id, nome: utilizadores.nome, email: utilizadores.email, perfil: utilizadores.perfil })
    .from(sessoes)
    .innerJoin(utilizadores, eq(sessoes.utilizadorId, utilizadores.id))
    .where(and(eq(sessoes.id, hashToken(token)), gt(sessoes.expiraEm, new Date()), eq(utilizadores.ativo, true)))
    .limit(1);
  return linha ?? null;
}

/**
 * Exige uma sessão válida na gestão, com qualquer perfil. Para as páginas e
 * ações de uma secção, usar exigirAcesso, que também verifica o perfil.
 */
export async function exigirSessao(): Promise<Administrador> {
  const admin = await administradorAtual();
  if (!admin) redirect("/admin/entrar");
  return admin;
}

/**
 * Exige uma sessão válida com acesso à área indicada. Usar no início de
 * todas as páginas e ações do painel: as ações do servidor podem ser chamadas
 * diretamente, por isso a verificação tem de estar em cada uma.
 */
export async function exigirAcesso(area: Area): Promise<Administrador> {
  const admin = await exigirSessao();
  if (!temAcesso(admin.perfil, area)) {
    redirect(`/admin?erro=${encodeURIComponent("O seu perfil não tem acesso a essa parte da gestão.")}`);
  }
  return admin;
}

export type ResultadoEntrada = { ok: true } | { ok: false; erro: string };

/** Entrada com email, palavra-passe e código da app de autenticação (dois passos). */
export async function entrar(email: string, palavraPasse: string, codigo: string): Promise<ResultadoEntrada> {
  const db = obterDb();
  const emailNormalizado = email.trim().toLowerCase();
  const desde = new Date(Date.now() - JANELA_FALHAS_MIN * 60_000);

  const [{ falhas }] = await db
    .select({ falhas: sql<number>`count(*)::int` })
    .from(tentativasEntrada)
    .where(
      and(
        eq(tentativasEntrada.email, emailNormalizado),
        eq(tentativasEntrada.sucesso, false),
        gte(tentativasEntrada.criadoEm, desde),
      ),
    );
  if (falhas >= MAX_FALHAS) {
    return { ok: false, erro: `Demasiadas tentativas falhadas. Tente de novo dentro de ${JANELA_FALHAS_MIN} minutos.` };
  }

  const falhar = async (): Promise<ResultadoEntrada> => {
    await db.insert(tentativasEntrada).values({ email: emailNormalizado, sucesso: false });
    return { ok: false, erro: "Email, palavra-passe ou código errados." };
  };

  const [utilizador] = await db
    .select()
    .from(utilizadores)
    .where(and(eq(utilizadores.email, emailNormalizado), eq(utilizadores.ativo, true)))
    .limit(1);
  if (!utilizador || !(await verificarPalavraPasse(palavraPasse, utilizador.hashPalavraPasse))) {
    return falhar();
  }
  const passo = verificarCodigo(utilizador.segredoTotp, codigo, utilizador.ultimoPassoTotp);
  if (passo === null) return falhar();

  const token = randomBytes(32).toString("base64url");
  const expiraEm = new Date(Date.now() + DURACAO_HORAS * 3_600_000);
  await db.transaction(async (tx) => {
    await tx.update(utilizadores).set({ ultimoPassoTotp: passo }).where(eq(utilizadores.id, utilizador.id));
    await tx.insert(sessoes).values({ id: hashToken(token), utilizadorId: utilizador.id, expiraEm });
    await tx.insert(tentativasEntrada).values({ email: emailNormalizado, sucesso: true });
    await tx.delete(sessoes).where(lt(sessoes.expiraEm, new Date()));
  });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiraEm,
  });
  return { ok: true };
}

export async function sair(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await obterDb().delete(sessoes).where(eq(sessoes.id, hashToken(token)));
  }
  jar.delete(COOKIE);
}

/** Termina as outras sessões da pessoa (noutros computadores), mantendo a atual. */
export async function terminarOutrasSessoes(utilizadorId: number): Promise<void> {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await obterDb()
    .delete(sessoes)
    .where(and(eq(sessoes.utilizadorId, utilizadorId), ne(sessoes.id, hashToken(token))));
}

/** Regista uma alteração feita no painel (quem, o quê, quando). */
export async function registar(admin: Administrador | null, acao: string, detalhe?: string): Promise<void> {
  await obterDb()
    .insert(registoAlteracoes)
    .values({ utilizadorId: admin?.id ?? null, acao, detalhe: detalhe ?? null });
}
