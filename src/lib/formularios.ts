import { redirect } from "next/navigation";

/** Texto de um campo de formulário, sem espaços a mais. */
export function campo(dados: FormData, nome: string, maximo = 500): string {
  const valor = dados.get(nome);
  return typeof valor === "string" ? valor.trim().slice(0, maximo) : "";
}

export function inteiro(dados: FormData, nome: string): number | null {
  const texto = campo(dados, nome, 20);
  if (!/^-?\d+$/.test(texto)) return null;
  return Number(texto);
}

export function caixa(dados: FormData, nome: string): boolean {
  return dados.get(nome) === "on";
}

/** Volta a uma página com uma mensagem de sucesso ou de erro (lida pelo componente Mensagem). */
export function voltar(caminho: string, mensagem: { ok?: string; erro?: string }): never {
  const url = new URL(caminho, "http://x");
  url.searchParams.delete("ok");
  url.searchParams.delete("erro");
  if (mensagem.ok) url.searchParams.set("ok", mensagem.ok);
  if (mensagem.erro) url.searchParams.set("erro", mensagem.erro);
  redirect(url.pathname + url.search);
}

export function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Ocorreu um erro inesperado.";
}

export type Parametros = Promise<{ [chave: string]: string | string[] | undefined }>;

export function primeiro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

export { urlSite } from "./site";
