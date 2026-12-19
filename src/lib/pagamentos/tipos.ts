export type MetodoOnline = "cartao" | "mbway" | "multibanco";

export interface PedidoPagamento {
  pagamentoId: number;
  numeroEncomenda: string;
  valorCentimos: number;
  metodo: MetodoOnline;
  email: string;
  telefone?: string;
  /** Endereço para onde o cliente volta depois de pagar com cartão. */
  urlRetorno: string;
}

export type InstrucoesPagamento =
  /** Cartão: o cliente é enviado para a página segura do prestador. */
  | { tipo: "redirecionar"; url: string; referenciaExterna: string }
  /** Multibanco: entidade e referência para pagar no multibanco ou no homebanking. */
  | { tipo: "referencia"; entidade: string; referencia: string; expiraEm: Date; referenciaExterna: string }
  /** MB WAY: o cliente aceita o pedido na app no telemóvel. */
  | { tipo: "mbway"; telefone: string; expiraEm: Date; referenciaExterna: string };

/** Confirmação vinda do prestador (normalmente por webhook). */
export interface Confirmacao {
  referenciaExterna: string;
  estado: "pago" | "falhado" | "expirado";
  valorCentimos?: number;
}

/**
 * Um prestador de pagamentos (cartão, MB WAY e Multibanco com uma só
 * integração). Para ligar um prestador real, criar uma implementação desta
 * interface e escolhê-la com a variável PAGAMENTOS_PRESTADOR.
 */
export interface PrestadorPagamentos {
  nome: string;
  criar(pedido: PedidoPagamento): Promise<InstrucoesPagamento>;
  /** Valida e interpreta uma notificação do prestador. Deve recusar notificações não assinadas. */
  lerNotificacao(pedido: Request): Promise<Confirmacao | null>;
}
