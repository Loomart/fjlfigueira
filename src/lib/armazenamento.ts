import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Armazenamento das fotos dos artigos. Por agora numa pasta do servidor
 * (UPLOADS_DIR, por omissão ./uploads). Mais tarde pode passar para um
 * armazenamento de objetos na cloud mantendo estas mesmas funções.
 */
const TIPOS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const TAMANHO_MAXIMO = 8 * 1024 * 1024;

function pasta(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR ?? "uploads");
}

/** Nomes gerados pela aplicação: só letras, números e a extensão. */
export function nomeValido(nome: string): boolean {
  return /^[a-z0-9]{24}\.(jpg|png|webp)$/.test(nome);
}

export function tipoDoFicheiro(nome: string): string {
  const ext = nome.split(".").pop();
  return Object.entries(TIPOS).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
}

export async function guardarImagem(ficheiro: File): Promise<string> {
  const extensao = TIPOS[ficheiro.type];
  if (!extensao) throw new Error("Só se aceitam imagens JPG, PNG ou WebP.");
  if (ficheiro.size > TAMANHO_MAXIMO) throw new Error("A imagem tem mais de 8 MB.");
  const nome = `${randomBytes(12).toString("hex")}.${extensao}`;
  await mkdir(pasta(), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ pasta(), nome), Buffer.from(await ficheiro.arrayBuffer()));
  return nome;
}

export async function lerImagem(nome: string): Promise<Buffer | null> {
  if (!nomeValido(nome)) return null;
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ pasta(), nome));
  } catch {
    return null;
  }
}

export async function apagarImagem(nome: string): Promise<void> {
  if (!nomeValido(nome)) return;
  await unlink(path.join(/*turbopackIgnore: true*/ pasta(), nome)).catch(() => undefined);
}
