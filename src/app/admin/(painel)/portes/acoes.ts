"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { obterDb } from "@/db";
import { zonasPortes } from "@/db/schema";
import { exigirAdministrador, registar } from "@/lib/auth/sessao";
import { caixa, campo, mensagemDeErro, voltar } from "@/lib/formularios";
import { lerEscaloes, lerIntervalos } from "@/lib/portes";
import { paraCentimos } from "@/lib/precos";

const CAMINHO = "/admin/portes";

function lerZona(dados: FormData) {
  const nome = campo(dados, "nome", 100);
  if (!nome) throw new Error("O nome é obrigatório.");
  const modo = campo(dados, "modo");
  if (modo !== "local" && modo !== "transportadora") throw new Error("Escolha o tipo de entrega.");
  const codigosPostais = campo(dados, "codigosPostais", 2000);
  lerIntervalos(codigosPostais); // valida
  if (modo === "local" && !codigosPostais) throw new Error("A entrega local precisa dos códigos postais da zona.");
  const gratis = campo(dados, "gratis", 20);
  return {
    nome,
    modo: modo as "local" | "transportadora",
    codigosPostais,
    escaloes: lerEscaloes(campo(dados, "escaloes", 2000)),
    gratisAPartirDeCentimos: gratis ? paraCentimos(gratis) : null,
    prazo: campo(dados, "prazo", 200) || null,
    ativa: caixa(dados, "ativa"),
  };
}

export async function guardarZona(id: number | null, dados: FormData) {
  const admin = await exigirAdministrador();
  try {
    const valores = lerZona(dados);
    const db = obterDb();
    if (id) await db.update(zonasPortes).set(valores).where(eq(zonasPortes.id, id));
    else await db.insert(zonasPortes).values(valores);
    await registar(admin, id ? "zona de portes alterada" : "zona de portes criada", valores.nome);
  } catch (erro) {
    voltar(CAMINHO, { erro: mensagemDeErro(erro) });
  }
  revalidatePath(CAMINHO);
  voltar(CAMINHO, { ok: "Zona guardada." });
}

export async function apagarZona(id: number) {
  const admin = await exigirAdministrador();
  await obterDb().delete(zonasPortes).where(eq(zonasPortes.id, id));
  await registar(admin, "zona de portes apagada", String(id));
  voltar(CAMINHO, { ok: "Zona apagada." });
}
