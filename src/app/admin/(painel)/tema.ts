/** Temas da área de gestão. O escolhido fica num cookie, para o servidor o aplicar logo. */
export const TEMAS = ["claro", "escuro", "pastel"] as const;
export type Tema = (typeof TEMAS)[number];
export const COOKIE_TEMA = "tema-gestao";

export function lerTema(valor: string | undefined): Tema {
  return TEMAS.includes(valor as Tema) ? (valor as Tema) : "claro";
}
