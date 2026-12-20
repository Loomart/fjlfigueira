# Loja online

Loja online de informática, material escolar e de escritório, e mobiliário, com um modo balcão para as vendas na loja física.

A aplicação é a base de dados de produtos, preços e stock. Os artigos chegam uma vez, a partir da exportação CSV do programa de faturação. A partir daí, todas as vendas (online e ao balcão) passam pela aplicação, e cada venda é faturada no programa de faturação. Não há ligação automática entre os dois sistemas.

## Tecnologia

- [Next.js](https://nextjs.org) 16 (React, App Router) para o site e o painel
- PostgreSQL com [Drizzle ORM](https://orm.drizzle.team)
- TypeScript e [Vitest](https://vitest.dev) para os testes

## Arrancar em desenvolvimento

```bash
npm install
cp .env.example .env              # ajustar DATABASE_URL se for preciso
docker compose up -d              # base de dados PostgreSQL local
npm run db:migrar                 # cria as tabelas
npm run importar -- dados-exemplo/exportacao-exemplo.csv --curadoria dados-exemplo/curadoria-exemplo.csv
ADMIN_PALAVRA_PASSE='uma-palavra-passe-longa' npm run admin:criar -- admin@exemplo.pt "Administrador"
npm run dev                       # http://localhost:3000 (painel em /admin)
```

O `admin:criar` mostra um segredo e um endereço `otpauth://`: adicione-o numa app de autenticação (Google Authenticator, Microsoft Authenticator, …). Para entrar no painel são precisos o email, a palavra-passe (12 caracteres ou mais) e o código de 6 dígitos da app. Voltar a correr o comando com o mesmo email repõe a palavra-passe e o segredo.

## Demonstração online (Vercel + Neon)

Para ver a loja a funcionar com dados fictícios, sem pagamentos reais. Tudo nos planos gratuitos.

1. Em [vercel.com/new](https://vercel.com/new), importar este repositório do GitHub (não é preciso mudar as opções de compilação: estão em `vercel.json`).
2. Antes de carregar em *Deploy*, em *Environment Variables*, juntar:
   - `LOJA_DEMO` = `1`
   - `ADMIN_PALAVRA_PASSE` = uma palavra-passe com 12 caracteres ou mais, para o painel
3. Carregar em *Deploy*. A primeira compilação falha por faltar a base de dados: é normal.
4. No projeto, separador *Storage* → *Create Database* → **Neon** (Postgres) → plano gratuito → ligar ao projeto. Isto cria a variável `DATABASE_URL`.
5. Separador *Deployments* → no último, *⋯* → *Redeploy*.

Em cada publicação, `npm run db:preparar` aplica as migrações. Em modo demonstração, se a loja ainda não tiver artigos, carrega os artigos de `dados-exemplo/demo-*.csv`, duas zonas de portes de exemplo e marca as categorias de mobiliário com orçamento de portes, e cria as contas do painel `admin@exemplo.pt` (administrador) e `vendedor@exemplo.pt` (vendedor), as duas com a palavra-passe `ADMIN_PALAVRA_PASSE`.

No modo demonstração (`LOJA_DEMO=1`):

- todas as páginas mostram um aviso de que a loja é fictícia, e os motores de pesquisa não a indexam;
- os pagamentos usam o prestador simulado (confirma-se o pagamento à mão, nada é cobrado);
- sem `SMTP_URL`, os emails não são enviados, só ficam no registo do Vercel (*Logs*);
- a página de entrada do painel (`/admin`) já traz o email e o código de dois passos das contas de demonstração (administrador e vendedor): só é preciso a palavra-passe. Estas duas contas não podem ser alteradas no painel;
- no Vercel as fotos ficam na base de dados (até 4 MB cada).

Para abrir ao público, retirar `LOJA_DEMO` e seguir a lista abaixo.

## Como funciona

**Loja (público):** catálogo com categorias, pesquisa e ordenação; página de produto; carrinho; checkout sem conta (nome, email, telemóvel, NIF opcional, morada); escolha da entrega com os portes já calculados; página da encomenda (link secreto enviado por email) onde o cliente paga e acompanha o estado.

**Pagamentos:** MB WAY (em destaque), cartão e referência Multibanco, através de um só prestador. A encomenda só fica paga quando o prestador confirma (notificação assinada em `/api/pagamentos/notificacao`). A confirmação é idempotente e só nessa altura se desconta o stock e a venda entra na lista *por faturar*. O prestador `simulado` serve para testes: cria referências fictícias e uma página onde se confirma o pagamento à mão. Para ligar um prestador real, implementar a interface `PrestadorPagamentos` (`src/lib/pagamentos/tipos.ts`) e registá-la em `src/lib/pagamentos/index.ts`.

**Portes:** levantamento na loja grátis; entrega local nos códigos postais configurados; transportadora no Continente por escalões de valor; mobiliário (categorias marcadas com *orçamento de portes*) e Açores/Madeira pedem orçamento: o responsável indica os portes no painel e o cliente recebe o valor por email para pagar.

**Painel (`/admin`, contas da equipa com dois passos):**

- **Utilizadores e perfis:** cada pessoa tem a sua conta, com um de três perfis (`src/lib/auth/perfis.ts`): *vendedor* (só vendas: balcão, por faturar, encomendas e clientes), *gestor da loja* (vendas, clientes, artigos, categorias, portes e registo) e *administrador* (tudo, incluindo Utilizadores). O menu e o guia só mostram o que o perfil pode abrir, e cada página e ação do servidor verifica o perfil com `exigirAcesso(área)`. Em *Utilizadores*, um administrador cria contas (a palavra-passe provisória e o código QR da app de autenticação aparecem uma única vez), muda o perfil, desativa contas (a pessoa sai logo) e repõe o acesso de quem perdeu a palavra-passe ou o telemóvel. Fica sempre pelo menos um administrador ativo e ninguém se tira a si próprio o acesso. Em *A minha conta* (carregar no nome, no menu) cada pessoa muda a sua palavra-passe. A primeira conta cria-se com `npm run admin:criar`.

- **Balcão:** venda presencial com leitor de código de barras (o leitor escreve o código e carrega Enter). Também aceita o código do artigo ou parte do nome. Fecha a venda com numerário, multibanco (terminal) ou MB WAY e desconta o stock.
- **Por faturar:** todas as vendas pagas (site e balcão) sem fatura, com código, quantidade, preço sem IVA e taxa de IVA de cada linha, para passar a fatura-recibo no programa de faturação. Depois escreve-se o número da fatura. O mesmo número não pode ser usado duas vezes.
- **Encomendas:** estado, orçamento de portes, pronta para levantar, enviada (com número de seguimento), entregue, cancelar (repõe o stock), notas internas. O cliente recebe email a cada passo.
- **Clientes:** uma ficha por cliente (nome, email, telefone, NIF, morada, notas internas), criada sozinha na primeira compra no site (ligada pelo email) ou numa venda ao balcão com NIF. Na ficha corrige-se a morada ou os contactos e, de uma vez, as encomendas do site que ainda não foram enviadas; também se pode corrigir diretamente na página da encomenda. Uma compra nova no site só preenche campos vazios da ficha, para não desfazer correções feitas na loja. Os portes não são recalculados quando a morada muda. Apagar a ficha não apaga as encomendas.
- **Artigos e stock:** pesquisa, edição (nome, descrição, marca, categoria, preço sem IVA, IVA, código de barras, vender no site), artigos novos, entradas de mercadoria, acertos após contagem, histórico de movimentos e fotos.
- **Categorias, Portes e Registo** de todas as alterações feitas no painel.

**Guias passo a passo:** na primeira entrada no painel abre um guia que mostra cada secção, em linguagem simples; na loja, um guia curto (procurar, categorias, carrinho, pagar) abre na primeira visita à página inicial. Os dois têm "Ver mais tarde" (volta a abrir na próxima visita), "Não mostrar mais" e um botão para os rever quando se quiser ("Ver o guia" no menu do painel, "Como comprar" na loja). A escolha fica guardada no navegador. Os passos estão em `src/app/admin/(painel)/GuiaGestao.tsx` e `src/app/(loja)/GuiaLoja.tsx`; cada passo aponta para um elemento com o atributo `data-guia`.

## Antes de abrir ao público

1. Base de dados PostgreSQL gerida na cloud e `npm run db:migrar`.
2. Prestador de pagamentos real (contrato com cartão, MB WAY e Multibanco) ligado e `PAGAMENTOS_PRESTADOR` definido. Em produção a loja recusa pagar sem prestador configurado.
3. `SMTP_URL` e `EMAIL_REMETENTE` para os emails aos clientes.
4. `URL_SITE` com o domínio final.
5. Dados da empresa (`EMPRESA_*`, incluindo o nome comercial `EMPRESA_MARCA`; o logótipo está em `public/logotipo.svg`) e revisão dos textos legais em `src/app/(loja)/info/[pagina]/page.tsx`.
6. Zonas de portes configuradas no painel e categorias de mobiliário marcadas com orçamento de portes.
7. Fotos: numa pasta (`UPLOADS_DIR`) num disco persistente, com cópias de segurança, ou na base de dados (`ARMAZENAMENTO_FOTOS=basedados`, a opção por omissão no Vercel).
8. `LOJA_DEMO` retirado.

## Carga inicial de artigos

```bash
npm run importar -- <exportacao.csv> [--curadoria <curadoria.csv>]
```

- **Exportação:** o CSV de artigos tal como sai do programa de faturação (com as colunas `Código`, `Estado`, `Tipo`, `Descrição`, `Preço`, `Unidade`, `IVA`, `Código de Barras`, `Existências`, …). Os preços vêm **sem IVA**. Colunas internas, como observações ou utilizadores, são ignoradas.
- **Curadoria (opcional):** correções feitas à mão, por código: `codigo, nome, categoria, subcategoria, marca, venda_online`. As células vazias mantêm o valor da exportação.
- Só são criados artigos **novos**. Um artigo que já existe na loja nunca é alterado pela importação, porque depois da carga inicial é a aplicação que manda.
- Ficam fora do site: serviços, bens da empresa, artigos inativos, artigos sem preço e alugueres ou reparações. Os artigos sem stock continuam no site como "sob encomenda".
- Cada artigo novo recebe um movimento de stock do tipo `carga_inicial`.

> **Dados reais nunca entram no repositório.** As exportações e listas reais ficam fora do projeto (ou na pasta `dados/`, que está no `.gitignore`). Em `dados-exemplo/` só há dados genéricos.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Compilação e servidor de produção |
| `npm test` | Testes |
| `npm run lint` | Verificação do código |
| `npm run db:gerar` | Gera uma migração depois de mudar `src/db/schema.ts` |
| `npm run db:migrar` | Aplica as migrações |
| `npm run db:preparar` | Aplica as migrações e, em modo demonstração, carrega os dados de exemplo (corre ao publicar) |
| `npm run importar` | Carga inicial de artigos |
| `npm run admin:criar` | Cria ou repõe uma conta de administrador (a primeira; as outras criam-se no painel) |

## Estrutura

```
src/db/schema.ts             tabelas (artigos, stock, fotos, encomendas, pagamentos, portes, administração)
src/lib/vendas.ts            encomendas, pagamentos, vendas ao balcão, faturação e stock
src/lib/pagamentos/          prestador de pagamentos (interface e simulado)
src/lib/portes.ts            cálculo de portes
src/lib/auth/                palavras-passe, códigos de dois passos e sessões
src/lib/importacao/          leitura da exportação, regras do site, curadoria e importação
src/app/(loja)/              site público (catálogo, produto, carrinho, checkout, encomenda, páginas legais)
src/app/admin/               painel de administração
src/app/api/pagamentos/      notificações do prestador de pagamentos
scripts/                     linha de comandos (importação, criar administrador)
dados-exemplo/               ficheiros CSV de exemplo, com dados genéricos
drizzle/                     migrações da base de dados
```

## Para mais tarde

- Contas de cliente com entrada no site (histórico de encomendas). Por agora a compra é sempre sem conta e o cliente acompanha pela página da encomenda; a loja já guarda e corrige os dados de cada cliente na gestão (*Clientes*).
- Serviço de impressão online com levantamento na loja (fase 2).
