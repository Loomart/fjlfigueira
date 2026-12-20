"use server";

import { eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { utilizadores } from "@/db/schema";
import { criarHash, palavraPasseValida, verificarPalavraPasse } from "@/lib/auth/palavra-passe";
import { exigirSessao, registar, terminarOutrasSessoes } from "@/lib/auth/sessao";
import { eContaDemo } from "@/lib/demo";
import { campo, voltar } from "@/lib/formularios";

const CAMINHO = "/admin/conta";

/** Cada pessoa muda a sua própria palavra-passe; as outras sessões dela terminam. */
export async function mudarPalavraPasse(dados: FormData) {
  const admin = await exigirSessao();
  if (eContaDemo(admin.email)) voltar(CAMINHO, { erro: "Na demonstração, a palavra-passe das contas de exemplo não muda." });
  const atual = campo(dados, "atual", 200);
  const nova = campo(dados, "nova", 200);
  const repetida = campo(dados, "repetida", 200);
  const db = obterDb();
  const [conta] = await db
    .select({ hash: utilizadores.hashPalavraPasse })
    .from(utilizadores)
    .where(eq(utilizadores.id, admin.id));
  if (!conta || !(await verificarPalavraPasse(atual, conta.hash))) {
    voltar(CAMINHO, { erro: "A palavra-passe atual está errada." });
  }
  const problema = palavraPasseValida(nova);
  if (problema) voltar(CAMINHO, { erro: problema });
  if (nova !== repetida) voltar(CAMINHO, { erro: "As duas palavras-passe novas não são iguais." });
  if (nova === atual) voltar(CAMINHO, { erro: "A palavra-passe nova tem de ser diferente da atual." });

  await db.update(utilizadores).set({ hashPalavraPasse: await criarHash(nova) }).where(eq(utilizadores.id, admin.id));
  await terminarOutrasSessoes(admin.id);
  await registar(admin, "palavra-passe mudada", admin.email);
  voltar(CAMINHO, { ok: "Palavra-passe mudada. Nos outros computadores, terá de voltar a entrar." });
}
