import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EMPRESA } from "@/lib/empresa";

/*
 * Textos de base para as páginas legais. Devem ser revistos pela empresa
 * (e, se possível, por um jurista) antes de abrir a loja ao público.
 */
const PAGINAS: Record<string, { titulo: string; conteudo: React.ReactNode }> = {
  contactos: {
    titulo: "Contactos",
    conteudo: (
      <>
        <p>
          <strong>{EMPRESA.nome}</strong>
          <br />
          {EMPRESA.morada}
          <br />
          NIF {EMPRESA.nif}
        </p>
        <p>
          Email: <a href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a>
          <br />
          Telefone: {EMPRESA.telefone} (chamada para a rede fixa nacional)
          <br />
          Horário da loja: {EMPRESA.horario}
        </p>
      </>
    ),
  },
  "envios-e-devolucoes": {
    titulo: "Envios e devoluções",
    conteudo: (
      <>
        <h2>Formas de entrega</h2>
        <ul>
          <li>
            <strong>Levantamento na loja</strong>, grátis. Avisamos por email quando a encomenda estiver pronta.
          </li>
          <li>
            <strong>Entrega local</strong> com a nossa carrinha, nos códigos postais indicados no checkout.
          </li>
          <li>
            <strong>Transportadora</strong> para Portugal Continental. O valor dos portes aparece antes de pagar.
          </li>
          <li>
            Mobiliário e envios para os Açores e a Madeira têm <strong>orçamento de portes</strong>: enviamos o valor
            por email e só paga depois de o aceitar.
          </li>
        </ul>
        <h2>Artigos sob encomenda</h2>
        <p>
          Os artigos sem stock são encomendados ao fornecedor depois do pagamento. O prazo depende do fornecedor e
          avisamos por email quando o artigo chegar.
        </p>
        <h2>Direito de livre resolução (devolução)</h2>
        <p>
          Nas compras feitas no site, pode desistir da compra no prazo de 14 dias a contar da receção dos artigos, sem
          indicar o motivo, nos termos do Decreto-Lei n.º 24/2014. Para isso, envie-nos um email para {EMPRESA.email}{" "}
          com o número da encomenda. Os artigos devem ser devolvidos em bom estado no prazo de 14 dias após a
          comunicação. Reembolsamos o valor pago, incluindo os portes de envio da opção mais barata, no prazo de 14 dias,
          pelo mesmo meio de pagamento. Os custos da devolução ficam a cargo do cliente, salvo artigo com defeito.
        </p>
        <p>
          Não se aplica o direito de livre resolução a software ou consumíveis selados que tenham sido abertos, nem a
          artigos feitos à medida.
        </p>
        <h2>Garantia</h2>
        <p>
          Os bens têm a garantia legal de conformidade de 3 anos (Decreto-Lei n.º 84/2021). Em caso de avaria ou
          defeito, contacte-nos com o número da encomenda ou da fatura.
        </p>
      </>
    ),
  },
  termos: {
    titulo: "Termos e condições",
    conteudo: (
      <>
        <h2>1. Quem somos</h2>
        <p>
          Este site é explorado por {EMPRESA.nome}, NIF {EMPRESA.nif}, com sede em {EMPRESA.morada}. Contacto:{" "}
          {EMPRESA.email}.
        </p>
        <h2>2. Preços</h2>
        <p>
          Os preços estão em euros e incluem IVA à taxa legal em vigor. Os portes, quando existem, aparecem à parte antes
          de confirmar a encomenda. Os preços praticados no site são iguais aos da loja.
        </p>
        <h2>3. Encomendas e pagamento</h2>
        <p>
          A encomenda fica registada ao confirmar o checkout e recebe um email com o resumo. O pagamento é feito por MB
          WAY, cartão ou referência Multibanco. A encomenda só é preparada depois de o pagamento ser confirmado. A
          fatura-recibo é emitida após o pagamento e enviada por email.
        </p>
        <h2>4. Disponibilidade</h2>
        <p>
          Cada artigo indica se está disponível ou sob encomenda. Se um artigo deixar de estar disponível no fornecedor,
          contactamos o cliente e reembolsamos o valor desse artigo.
        </p>
        <h2>5. Entregas, devoluções e garantia</h2>
        <p>
          Ver a página <Link href="/info/envios-e-devolucoes">Envios e devoluções</Link>.
        </p>
        <h2>6. Resolução de litígios</h2>
        <p>
          Em caso de litígio, o consumidor pode recorrer a uma entidade de resolução alternativa de litígios de consumo.
          A lista completa está disponível no Portal do Consumidor (www.consumidor.gov.pt). Pode também usar o{" "}
          <a href="https://www.livroreclamacoes.pt" rel="noopener noreferrer" target="_blank">
            Livro de Reclamações Eletrónico
          </a>
          .
        </p>
      </>
    ),
  },
  privacidade: {
    titulo: "Política de privacidade",
    conteudo: (
      <>
        <p>
          O responsável pelo tratamento dos dados é {EMPRESA.nome}, NIF {EMPRESA.nif}. Contacto para questões de
          privacidade: {EMPRESA.email}.
        </p>
        <h2>Que dados recolhemos e para quê</h2>
        <ul>
          <li>Nome, email, telefone, morada e NIF: para processar a encomenda, entregar e faturar.</li>
          <li>Dados de pagamento: tratados diretamente pelo prestador de pagamentos; não guardamos dados de cartões.</li>
          <li>Um cookie técnico com o conteúdo do carrinho. Não usamos cookies de publicidade nem de análise.</li>
        </ul>
        <h2>Durante quanto tempo</h2>
        <p>
          Os dados das encomendas e faturas são guardados durante o prazo exigido pela lei fiscal (10 anos). Os restantes
          são apagados quando deixam de ser necessários.
        </p>
        <h2>Partilha</h2>
        <p>
          Partilhamos apenas o necessário com a transportadora (para a entrega) e com o prestador de pagamentos. Não
          vendemos nem cedemos dados a terceiros.
        </p>
        <h2>Os seus direitos</h2>
        <p>
          Pode pedir acesso, retificação, apagamento, limitação ou portabilidade dos seus dados, e opor-se ao tratamento,
          por email. Pode ainda apresentar reclamação à Comissão Nacional de Proteção de Dados (www.cnpd.pt).
        </p>
      </>
    ),
  },
};

export function generateStaticParams() {
  return Object.keys(PAGINAS).map((pagina) => ({ pagina }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ pagina: string }> }): Promise<Metadata> {
  const p = PAGINAS[(await params).pagina];
  return { title: p ? `${p.titulo} · Loja online` : "Página não encontrada" };
}

export default async function Informacao({ params }: { params: Promise<{ pagina: string }> }) {
  const p = PAGINAS[(await params).pagina];
  if (!p) notFound();
  return (
    <main className="contentor" style={{ maxWidth: 760 }}>
      <h1>{p.titulo}</h1>
      {p.conteudo}
    </main>
  );
}
