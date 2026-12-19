import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Autenticação em dois passos (TOTP, RFC 6238), compatível com as apps de
 * autenticação habituais: códigos de 6 dígitos que mudam a cada 30 segundos.
 */
const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const PERIODO = 30;
const DIGITOS = 6;

export function base32Codificar(dados: Buffer): string {
  let bits = 0;
  let valor = 0;
  let saida = "";
  for (const byte of dados) {
    valor = ((valor << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      saida += ALFABETO[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) saida += ALFABETO[(valor << (5 - bits)) & 31];
  return saida;
}

export function base32Descodificar(texto: string): Buffer {
  const limpo = texto.replace(/=+$/, "").replace(/\s/g, "").toUpperCase();
  let bits = 0;
  let valor = 0;
  const bytes: number[] = [];
  for (const letra of limpo) {
    const indice = ALFABETO.indexOf(letra);
    if (indice < 0) throw new Error("Segredo TOTP inválido");
    valor = ((valor << 5) | indice) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function gerarSegredo(): string {
  return base32Codificar(randomBytes(20));
}

export function passoAtual(agoraMs = Date.now()): number {
  return Math.floor(agoraMs / 1000 / PERIODO);
}

export function codigoParaPasso(segredo: string, passo: number): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(passo));
  const hmac = createHmac("sha1", base32Descodificar(segredo)).update(contador).digest();
  const deslocamento = hmac[hmac.length - 1] & 0xf;
  const numero = (hmac.readUInt32BE(deslocamento) & 0x7fffffff) % 10 ** DIGITOS;
  return numero.toString().padStart(DIGITOS, "0");
}

/**
 * Verifica um código aceitando um passo de tolerância para cada lado
 * (relógios ligeiramente desacertados). Devolve o passo aceite, ou null.
 * Passos iguais ou anteriores a `ultimoPassoUsado` são recusados, para o
 * mesmo código não poder ser usado duas vezes.
 */
export function verificarCodigo(
  segredo: string,
  codigo: string,
  ultimoPassoUsado = 0,
  agoraMs = Date.now(),
): number | null {
  const limpo = codigo.replace(/\s/g, "");
  if (!/^\d{6}$/.test(limpo)) return null;
  const atual = passoAtual(agoraMs);
  for (const passo of [atual - 1, atual, atual + 1]) {
    if (passo <= ultimoPassoUsado) continue;
    const esperado = Buffer.from(codigoParaPasso(segredo, passo));
    if (timingSafeEqual(esperado, Buffer.from(limpo))) return passo;
  }
  return null;
}

export function uriOtpauth(segredo: string, conta: string, emissor = "Loja online"): string {
  const rotulo = encodeURIComponent(`${emissor}:${conta}`);
  return `otpauth://totp/${rotulo}?secret=${segredo}&issuer=${encodeURIComponent(emissor)}&period=${PERIODO}&digits=${DIGITOS}`;
}
