/**
 * Perfis de acesso à gestão. Cada perfil dá acesso a um conjunto de áreas;
 * as páginas e as ações do servidor verificam a área antes de fazer seja o que for.
 */
export const PERFIS = ["vendedor", "gestor", "administrador"] as const;
export type Perfil = (typeof PERFIS)[number];

export const AREAS = ["vendas", "clientes", "catalogo", "registo", "utilizadores"] as const;
export type Area = (typeof AREAS)[number];

const ACESSOS: Record<Perfil, readonly Area[]> = {
  vendedor: ["vendas", "clientes"],
  gestor: ["vendas", "clientes", "catalogo", "registo"],
  administrador: ["vendas", "clientes", "catalogo", "registo", "utilizadores"],
};

export const NOMES_PERFIS: Record<Perfil, string> = {
  vendedor: "Vendedor",
  gestor: "Gestor da loja",
  administrador: "Administrador",
};

/** Explicação curta de cada perfil, para quem cria as contas. */
export const DESCRICOES_PERFIS: Record<Perfil, string> = {
  vendedor: "Só vendas: balcão, vendas por faturar, encomendas do site e fichas de clientes.",
  gestor: "Vendas, clientes, artigos e stock, categorias, portes e registo. Não gere utilizadores.",
  administrador: "Tudo, incluindo criar e desativar utilizadores.",
};

export function ePerfil(valor: unknown): valor is Perfil {
  return typeof valor === "string" && (PERFIS as readonly string[]).includes(valor);
}

export function areasDoPerfil(perfil: Perfil): readonly Area[] {
  return ACESSOS[perfil] ?? [];
}

export function temAcesso(perfil: Perfil, area: Area): boolean {
  return areasDoPerfil(perfil).includes(area);
}

/** Área a que pertence cada secção do menu (o Início é de todos). */
export const AREA_DA_SECCAO: Record<string, Area> = {
  balcao: "vendas",
  "por-faturar": "vendas",
  encomendas: "vendas",
  clientes: "clientes",
  artigos: "catalogo",
  categorias: "catalogo",
  portes: "catalogo",
  registo: "registo",
  utilizadores: "utilizadores",
};

/** Pode ver a secção do painel com este endereço (por exemplo /admin/artigos/12)? */
export function podeVerCaminho(perfil: Perfil, caminho: string): boolean {
  const seccao = caminho.split("/")[2];
  if (!seccao || seccao === "conta") return true;
  const area = AREA_DA_SECCAO[seccao];
  return area ? temAcesso(perfil, area) : temAcesso(perfil, "utilizadores");
}

/**
 * Regras para mudar o perfil ou desativar uma conta: ninguém se tira a si
 * próprio o acesso de administrador, e fica sempre pelo menos um administrador ativo.
 * Devolve a mensagem de erro, ou null se a mudança é permitida.
 */
export function problemaNaMudanca(opcoes: {
  propriaConta: boolean;
  perfilAtual: Perfil;
  ativoAtual: boolean;
  novoPerfil: Perfil;
  novoAtivo: boolean;
  administradoresAtivos: number;
}): string | null {
  const { propriaConta, perfilAtual, ativoAtual, novoPerfil, novoAtivo, administradoresAtivos } = opcoes;
  const deixaDeSerAdmin =
    perfilAtual === "administrador" && ativoAtual && (novoPerfil !== "administrador" || !novoAtivo);
  if (propriaConta && !novoAtivo) return "Não pode desativar a sua própria conta.";
  if (propriaConta && deixaDeSerAdmin) return "Não pode tirar a si próprio o perfil de administrador.";
  if (deixaDeSerAdmin && administradoresAtivos <= 1) return "Tem de ficar pelo menos um administrador ativo.";
  return null;
}
