/** NIF português: 9 dígitos com dígito de controlo (módulo 11). */
export function nifValido(nif: string): boolean {
  const n = nif.replace(/\s/g, "");
  if (!/^\d{9}$/.test(n)) return false;
  if (!"1235689".includes(n[0])) return false;
  const soma = [...n.slice(0, 8)].reduce((s, d, i) => s + Number(d) * (9 - i), 0);
  const resto = soma % 11;
  const controlo = resto < 2 ? 0 : 11 - resto;
  return controlo === Number(n[8]);
}

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/** Telemóvel português (9 dígitos a começar por 9), aceitando espaços e o indicativo +351. */
export function telemovelValido(telefone: string): boolean {
  return /^9\d{8}$/.test(normalizarTelefone(telefone));
}

export function normalizarTelefone(telefone: string): string {
  return telefone.replace(/[\s-]/g, "").replace(/^(\+351|00351)/, "");
}
