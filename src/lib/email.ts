import { createTransport, type Transporter } from "nodemailer";

/**
 * Envio de emails ao cliente (confirmação, pagamento, envio, pronto a levantar).
 * Com SMTP_URL definido (ex.: smtps://utilizador:senha@smtp.exemplo.pt:465),
 * os emails são enviados por SMTP com o remetente EMAIL_REMETENTE.
 * Sem SMTP_URL, o email só é escrito no registo do servidor (desenvolvimento).
 */
export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

const globalEmail = globalThis as unknown as { transporte?: Transporter };

function transporte(): Transporter | null {
  const url = process.env.SMTP_URL;
  if (!url) return null;
  globalEmail.transporte ??= createTransport(url);
  return globalEmail.transporte;
}

export async function enviarEmail(email: Email): Promise<void> {
  if (!email.para) return;
  const t = transporte();
  if (!t) {
    console.info(`[email] para: ${email.para} · assunto: ${email.assunto}\n${email.texto}`);
    return;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_REMETENTE ?? "loja@exemplo.pt",
      to: email.para,
      subject: email.assunto,
      text: email.texto,
    });
  } catch (erro) {
    // Um email falhado não pode desfazer uma venda já registada.
    console.error(`[email] falhou o envio para ${email.para}:`, erro);
  }
}
