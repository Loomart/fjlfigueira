import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;

const TAMANHO_CHAVE = 64;

/** Hash forte (scrypt com sal aleatório). Formato: "scrypt$<sal>$<hash>" em base64. */
export async function criarHash(palavraPasse: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await scryptAsync(palavraPasse, sal, TAMANHO_CHAVE);
  return `scrypt$${sal.toString("base64")}$${chave.toString("base64")}`;
}

export async function verificarPalavraPasse(palavraPasse: string, hash: string): Promise<boolean> {
  const [algoritmo, salB64, chaveB64] = hash.split("$");
  if (algoritmo !== "scrypt" || !salB64 || !chaveB64) return false;
  const esperado = Buffer.from(chaveB64, "base64");
  const obtido = await scryptAsync(palavraPasse, Buffer.from(salB64, "base64"), esperado.length);
  return obtido.length === esperado.length && timingSafeEqual(obtido, esperado);
}

export function palavraPasseValida(palavraPasse: string): string | null {
  if (palavraPasse.length < 12) return "A palavra-passe tem de ter pelo menos 12 caracteres.";
  return null;
}
