"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import { COOKIE_CARRINHO } from "@/lib/carrinho";
import { carrinhoComEntregas } from "@/lib/entregas";
import { caixa, campo, mensagemDeErro, voltar } from "@/lib/formularios";
import { codigoPostalValido } from "@/lib/portes";
import { emailValido, nifValido, normalizarTelefone, telemovelValido } from "@/lib/validacao";
import { criarEncomendaOnline } from "@/lib/vendas";

export async function finalizarCompra(dados: FormData) {
  const codigoPostal = campo(dados, "codigoPostal", 8);
  const voltarAqui = `/checkout?cp=${encodeURIComponent(codigoPostal)}`;
  let token = "";
  try {
    const cliente = {
      nome: campo(dados, "nome", 200),
      email: campo(dados, "email", 200).toLowerCase(),
      telefone: normalizarTelefone(campo(dados, "telefone", 30)),
      nif: campo(dados, "nif", 20).replace(/\s/g, ""),
      morada: campo(dados, "morada", 300),
      codigoPostal,
      localidade: campo(dados, "localidade", 100),
      notas: campo(dados, "notas", 1000),
    };
    if (!cliente.nome) throw new Error("Indique o seu nome.");
    if (!emailValido(cliente.email)) throw new Error("Indique um email válido: é para lá que enviamos a confirmação.");
    if (cliente.telefone && !telemovelValido(cliente.telefone) && !/^2\d{8}$/.test(cliente.telefone)) {
      throw new Error("O número de telefone não parece válido.");
    }
    if (cliente.nif && !nifValido(cliente.nif)) throw new Error("O NIF não é válido.");
    if (!codigoPostalValido(codigoPostal)) throw new Error("Indique o código postal no formato 0000-000.");
    if (!caixa(dados, "termos")) throw new Error("Tem de aceitar os termos e condições.");

    const modo = campo(dados, "modo");
    if (modo !== "levantamento" && (!cliente.morada || !cliente.localidade)) {
      throw new Error("Indique a morada e a localidade de entrega.");
    }
    const db = obterDb();
    const { itens, opcoes } = await carrinhoComEntregas(db, await carrinhoAtual(), codigoPostal);
    if (itens.length === 0) throw new Error("O carrinho está vazio.");
    const opcao = opcoes.find((o) => o.modo === modo);
    if (!opcao || !opcao.disponivel) throw new Error("Escolha uma forma de entrega disponível.");
    const portes = "orcamento" in opcao ? null : opcao.precoCentimos;

    const encomenda = await criarEncomendaOnline(db, cliente, itens, { modo: opcao.modo, portesCentimos: portes });
    token = encomenda.tokenAcesso;
  } catch (erro) {
    voltar(voltarAqui, { erro: mensagemDeErro(erro) });
  }
  (await cookies()).delete(COOKIE_CARRINHO);
  redirect(`/encomenda/${token}`);
}
