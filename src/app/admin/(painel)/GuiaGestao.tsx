"use client";

import { Guia, type PassoGuia } from "@/components/guia/Guia";
import { podeVerCaminho, temAcesso, type Perfil } from "@/lib/auth/perfis";

/**
 * Guia da área de gestão, para quem a usa pela primeira vez.
 * Linguagem simples: quem vai usar a gestão não é técnico.
 */
const PASSOS: PassoGuia[] = [
  {
    titulo: "Bem-vindo à gestão da loja",
    texto:
      "Este guia mostra onde está cada coisa, em poucos minutos. Pode fechar quando quiser e voltar a vê-lo mais tarde no botão «Ver o guia», no menu.",
  },
  {
    alvo: "menu-inicio",
    titulo: "Início",
    texto: "É a primeira página que vê ao entrar. Mostra um resumo do que há para fazer hoje.",
  },
  {
    alvo: "resumo",
    titulo: "O que precisa de atenção",
    texto:
      "Cada quadrado conta uma tarefa: vendas por faturar, encomendas por preparar, orçamentos de portes, artigos a encomendar ao fornecedor. Os que precisam de atenção têm uma risca amarela. Carregue num quadrado para ver a lista.",
  },
  {
    alvo: "menu-balcao",
    titulo: "Balcão: vender na loja",
    texto:
      "Para vender a quem está na loja. Passe o leitor de código de barras no artigo (ou escreva o código ou o nome), escolha como o cliente pagou e confirme. O stock desconta sozinho.",
  },
  {
    alvo: "menu-por-faturar",
    titulo: "Por faturar",
    texto:
      "Aqui aparecem todas as vendas pagas, do site e do balcão, que ainda não têm fatura. Para cada uma, passe a fatura-recibo no programa de faturação, como sempre, e depois escreva aqui o número da fatura. A venda sai da lista.",
  },
  {
    alvo: "menu-encomendas",
    titulo: "Encomendas do site",
    texto:
      "As compras feitas na loja online. Aqui indica os portes quando o cliente pede orçamento, marca a encomenda como pronta para levantar ou como enviada, e vê o que já foi entregue. O cliente recebe um email a cada passo.",
  },
  {
    alvo: "menu-clientes",
    titulo: "Clientes",
    texto:
      "A ficha de cada cliente, criada sozinha quando compra no site (ou ao balcão com NIF). Se um cliente se enganou na morada e lhe telefona, corrija aqui: a correção passa também para as encomendas que ainda não foram enviadas.",
  },
  {
    alvo: "menu-artigos",
    titulo: "Artigos e stock",
    texto:
      "Todos os artigos da loja. Pode mudar preços e descrições, pôr fotos, registar mercadoria que chegou e acertar o stock depois de contar as prateleiras.",
  },
  {
    alvo: "menu-categorias",
    titulo: "Categorias",
    texto: "A arrumação dos artigos no site, por exemplo Informática ou Mobiliário. Raramente é preciso mexer aqui.",
  },
  {
    alvo: "menu-portes",
    titulo: "Portes",
    texto: "Os preços de envio: entrega na cidade, transportadora e os códigos postais da entrega local.",
  },
  {
    alvo: "menu-utilizadores",
    titulo: "Utilizadores",
    texto:
      "Aqui cria as contas de quem trabalha na gestão e escolhe o perfil de cada um: vendedor (só vendas), gestor da loja (vendas e artigos) ou administrador (tudo). Também pode desativar uma conta ou repor o acesso de quem perdeu o telemóvel.",
  },
  {
    alvo: "menu-registo",
    titulo: "Registo",
    texto: "O histórico de tudo o que foi mudado na gestão, quando e por quem. Útil para tirar dúvidas.",
  },
  {
    alvo: "ver-loja",
    titulo: "Ver a loja",
    texto: "Abre a loja online como os clientes a veem, noutro separador.",
  },
  {
    alvo: "tema",
    titulo: "Aspeto da gestão",
    texto: "Escolha o tema que lhe for mais confortável: claro, escuro ou pastel. A escolha fica guardada neste computador.",
  },
  {
    alvo: "gestao-botao",
    titulo: "Rever o guia",
    texto: "Sempre que quiser rever esta explicação, carregue aqui em «Ver o guia».",
  },
  {
    alvo: "conta",
    titulo: "A minha conta",
    texto: "Carregue no seu nome para mudar a sua palavra-passe. Por baixo do nome vê o seu perfil.",
  },
  {
    alvo: "sair",
    titulo: "Sair",
    texto: "No fim do dia, carregue aqui para sair, sobretudo se o computador for usado por outras pessoas. Bom trabalho!",
  },
];

/** Passos que este perfil pode ver: as secções a que não tem acesso ficam de fora. */
export function passosDoPerfil(perfil: Perfil): PassoGuia[] {
  return PASSOS.filter((p) => {
    if (p.alvo?.startsWith("menu-")) {
      const seccao = p.alvo.slice("menu-".length);
      return seccao === "inicio" || podeVerCaminho(perfil, `/admin/${seccao}`);
    }
    return true;
  }).map((p) =>
    p.alvo === "resumo" && !temAcesso(perfil, "catalogo")
      ? {
          ...p,
          texto:
            "Cada quadrado conta uma tarefa: vendas por faturar, encomendas por preparar e orçamentos de portes. Os que precisam de atenção têm uma risca amarela. Carregue num quadrado para ver a lista.",
        }
      : p,
  );
}

export function GuiaGestao({ perfil, classeBotao }: { perfil: Perfil; classeBotao?: string }) {
  return (
    <Guia
      id={perfil === "administrador" ? "gestao" : `gestao-${perfil}`}
      passos={passosDoPerfil(perfil)}
      abrirSozinhoEm={["/admin"]}
      rotulo="Ver o guia"
      classeBotao={classeBotao}
    />
  );
}
