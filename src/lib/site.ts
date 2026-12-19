/** Endereço público do site, para links em emails (ex.: https://loja.exemplo.pt). */
export function urlSite(): string {
  return (process.env.URL_SITE ?? "http://localhost:3000").replace(/\/$/, "");
}

export function urlEncomenda(tokenAcesso: string): string {
  return `${urlSite()}/encomenda/${tokenAcesso}`;
}
