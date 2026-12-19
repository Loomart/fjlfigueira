"use server";

import { redirect } from "next/navigation";
import { entrar, registar } from "@/lib/auth/sessao";
import { campo, voltar } from "@/lib/formularios";

export async function acaoEntrar(dados: FormData) {
  const resultado = await entrar(campo(dados, "email"), campo(dados, "palavraPasse", 200), campo(dados, "codigo", 10));
  if (!resultado.ok) voltar("/admin/entrar", { erro: resultado.erro });
  await registar(null, "entrada", campo(dados, "email"));
  redirect("/admin");
}
