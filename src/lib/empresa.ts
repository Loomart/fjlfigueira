/**
 * Dados da empresa que aparecem nas páginas legais e no rodapé.
 * PREENCHER antes de abrir a loja ao público (valores de exemplo).
 */
export const EMPRESA = {
  /** Nome comercial (texto alternativo do logótipo e títulos). */
  marca: process.env.EMPRESA_MARCA ?? "F.J.L. Figueira",
  /** Linha curta por baixo do nome comercial. */
  slogan: process.env.EMPRESA_SLOGAN ?? "Informática · Escritório · Mobiliário",
  nome: process.env.EMPRESA_NOME ?? "Nome da Empresa, Lda.",
  nif: process.env.EMPRESA_NIF ?? "500 000 000",
  morada: process.env.EMPRESA_MORADA ?? "Rua de Exemplo, 1, 1000-000 Localidade",
  email: process.env.EMPRESA_EMAIL ?? "loja@exemplo.pt",
  telefone: process.env.EMPRESA_TELEFONE ?? "200 000 000",
  horario: process.env.EMPRESA_HORARIO ?? "Segunda a sexta, 9h–19h · Sábado, 9h–13h",
};
