"use client";

import { Guia, type PassoGuia } from "@/components/guia/Guia";

/** Guia curto para clientes: como encontrar artigos e comprar. Abre sozinho só na página inicial. */
const PASSOS: PassoGuia[] = [
  {
    titulo: "Bem-vindo à nossa loja online",
    texto: "Mostramos-lhe em poucos passos como encontrar o que procura e fazer a sua compra. Pode saltar este guia a qualquer momento.",
  },
  {
    alvo: "pesquisa",
    titulo: "Procure um artigo",
    texto: "Escreva o nome, a marca ou a referência do que procura e carregue na lupa.",
  },
  {
    alvo: "categorias",
    titulo: "Ou explore por categoria",
    texto: "Informática, material escolar e de escritório, mobiliário… Escolha uma categoria para ver todos os artigos dessa área.",
  },
  {
    alvo: "carrinho",
    titulo: "O seu carrinho",
    texto:
      "Os artigos que escolher ficam aqui. Quando estiver pronto, abra o carrinho para finalizar a compra. Não precisa de criar conta.",
  },
  {
    titulo: "Pagar e receber",
    texto:
      "Pague com MB WAY, cartão ou referência Multibanco. Escolha levantar grátis na loja ou receber em casa. Recebe um email com uma ligação para acompanhar a encomenda.",
  },
  {
    alvo: "loja-botao",
    titulo: "Precisa de ajuda outra vez?",
    texto: "Pode rever este guia quando quiser, aqui em «Como comprar». Boas compras!",
  },
];

export function GuiaLoja({ classeBotao }: { classeBotao?: string }) {
  return <Guia id="loja" passos={PASSOS} abrirSozinhoEm={["/"]} rotulo="Como comprar" classeBotao={classeBotao} />;
}
