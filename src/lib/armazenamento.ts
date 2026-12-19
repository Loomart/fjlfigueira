import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { imagens } from "@/db/schema";

/**
 * Armazenamento das fotos dos artigos, escolhido por ARMAZENAMENTO_FOTOS:
 * - "pasta": numa pasta do servidor (UPLOADS_DIR, por omissão ./uploads);
 * - "basedados": na própria base de dados, para alojamentos sem disco
 *   persistente (ex.: Vercel, onde é a opção por omissão).
 */
function naBaseDeDados(): boolean {
  const escolha = process.env.ARMAZENAMENTO_FOTOS ?? (process.env.VERCEL ? "basedados" : "pasta");
  return escolha === "basedados";
}

const TIPOS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
/** O Vercel não aceita pedidos com mais de 4,5 MB, por isso lá o limite é 4 MB. */
export const TAMANHO_MAXIMO_MB = process.env.VERCEL ? 4 : 8;
const TAMANHO_MAXIMO = TAMANHO_MAXIMO_MB * 1024 * 1024;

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
  if (ficheiro.size > TAMANHO_MAXIMO) throw new Error(`A imagem tem mais de ${TAMANHO_MAXIMO_MB} MB.`);
  const nome = `${randomBytes(12).toString("hex")}.${extensao}`;
  const dados = Buffer.from(await ficheiro.arrayBuffer());
  if (naBaseDeDados()) {
    await obterDb().insert(imagens).values({ nome, tipo: ficheiro.type, dados });
    return nome;
  }
  await mkdir(pasta(), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ pasta(), nome), dados);
  return nome;
}

export async function lerImagem(nome: string): Promise<Buffer | null> {
  if (!nomeValido(nome)) return null;
  if (naBaseDeDados()) {
    const [imagem] = await obterDb().select({ dados: imagens.dados }).from(imagens).where(eq(imagens.nome, nome));
    return imagem?.dados ?? null;
  }
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ pasta(), nome));
  } catch {
    return null;
  }
}

export async function apagarImagem(nome: string): Promise<void> {
  if (!nomeValido(nome)) return;
  if (naBaseDeDados()) {
    await obterDb().delete(imagens).where(eq(imagens.nome, nome));
    return;
  }
  await unlink(path.join(/*turbopackIgnore: true*/ pasta(), nome)).catch(() => undefined);
}
