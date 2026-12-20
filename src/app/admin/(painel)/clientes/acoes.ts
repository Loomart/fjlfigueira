"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { exigirAcesso, registar } from "@/lib/auth/sessao";
import { apagarFicha, corrigirEncomenda, criarFicha, guardarFicha, type DadosFicha } from "@/lib/clientes";
import { caixa, campo, mensagemDeErro, voltar } from "@/lib/formularios";

function lerFicha(dados: FormData): DadosFicha {
  return {
    nome: campo(dados, "nome", 200),
    email: campo(dados, "email", 200),
    telefone: campo(dados, "telefone", 30),
    nif: campo(dados, "nif", 20),
    morada: campo(dados, "morada", 300),
    codigoPostal: campo(dados, "codigoPostal", 8),
    localidade: campo(dados, "localidade", 100),
  };
}

export async function acaoCriarCliente(dados: FormData) {
  const admin = await exigirAcesso("clientes");
  let id = 0;
  try {
    const ficha = lerFicha(dados);
    id = await criarFicha(obterDb(), ficha, campo(dados, "notas", 2000));
    await registar(admin, "cliente criado", `${id}: ${ficha.nome}`);
  } catch (erro) {
    voltar("/admin/clientes/novo", { erro: mensagemDeErro(erro) });
  }
  redirect(`/admin/clientes/${id}?ok=${encodeURIComponent("Ficha de cliente criada.")}`);
}

export async function acaoGuardarCliente(id: number, dados: FormData) {
  const admin = await exigirAcesso("clientes");
  const caminho = `/admin/clientes/${id}`;
  let mensagem = "Ficha guardada.";
  try {
    const ficha = lerFicha(dados);
    const aplicar = caixa(dados, "aplicarEncomendas");
    const n = await guardarFicha(obterDb(), id, ficha, campo(dados, "notas", 2000), aplicar);
    if (n > 0) {
      mensagem += ` Corrigida também ${n === 1 ? "1 encomenda" : `${n} encomendas`} por enviar. Os portes não são recalculados: confirme se a nova morada continua na mesma zona de entrega.`;
    }
    await registar(admin, "cliente alterado", `${id}: ${ficha.nome}${n ? ` (+${n} encomendas)` : ""}`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/admin", "layout");
  voltar(caminho, { ok: mensagem });
}

export async function acaoApagarCliente(id: number, dados: FormData) {
  const admin = await exigirAcesso("clientes");
  if (!caixa(dados, "confirmo")) {
    voltar(`/admin/clientes/${id}`, { erro: "Marque a confirmação para apagar a ficha." });
  }
  await apagarFicha(obterDb(), id);
  await registar(admin, "cliente apagado", String(id));
  revalidatePath("/admin", "layout");
  voltar("/admin/clientes", { ok: "Ficha apagada. As encomendas ficam guardadas com os dados de cada uma." });
}

/** Corrige contactos e morada de uma encomenda do site que ainda não saiu da loja. */
export async function acaoCorrigirEncomenda(encomendaId: number, dados: FormData) {
  const admin = await exigirAcesso("clientes");
  const caminho = `/admin/encomendas/${encomendaId}`;
  let mensagem = "Dados da encomenda corrigidos.";
  try {
    const ficha = lerFicha(dados);
    const atualizarFicha = caixa(dados, "atualizarFicha");
    const { mudouCodigoPostal } = await corrigirEncomenda(obterDb(), encomendaId, ficha, atualizarFicha);
    if (atualizarFicha) mensagem += " A ficha do cliente também foi atualizada.";
    if (mudouCodigoPostal) mensagem += " O código postal mudou e os portes não são recalculados: confirme se continua na mesma zona de entrega.";
    await registar(admin, "encomenda corrigida", `${encomendaId}: contactos/morada`);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/admin", "layout");
  voltar(caminho, { ok: mensagem });
}
