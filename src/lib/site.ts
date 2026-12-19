/** Endereço público do site, para links em emails (ex.: https://loja.exemplo.pt). */
export function urlSite(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.URL_SITE ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

export function urlEncomenda(tokenAcesso: string): string {
  return `${urlSite()}/encomenda/${tokenAcesso}`;
}
