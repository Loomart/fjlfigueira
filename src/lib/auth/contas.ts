import { randomInt } from "node:crypto";
import QRCode from "qrcode";
import { uriOtpauth } from "./totp";

/** Letras e números sem os que se confundem (0/o, 1/l/i). */
const ALFABETO = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Palavra-passe provisória, fácil de ditar ou copiar: 4 grupos de 4
 * caracteres separados por hífenes (19 caracteres, cerca de 79 bits).
 */
export function gerarPalavraPasseProvisoria(): string {
  const grupos: string[] = [];
  for (let g = 0; g < 4; g++) {
    let grupo = "";
    for (let i = 0; i < 4; i++) grupo += ALFABETO[randomInt(ALFABETO.length)];
    grupos.push(grupo);
  }
  return grupos.join("-");
}

/** Dados de acesso a mostrar uma única vez, logo depois de criar ou repor uma conta. */
export interface DadosAcesso {
  nome: string;
  email: string;
  palavraPasse: string;
  segredo: string;
  /** Código QR (SVG) para ler com a app de autenticação. */
  qrSvg: string;
}

export async function dadosAcesso(nome: string, email: string, palavraPasse: string, segredo: string): Promise<DadosAcesso> {
  const qrSvg = await QRCode.toString(uriOtpauth(segredo, email), { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return { nome, email, palavraPasse, segredo, qrSvg };
}
