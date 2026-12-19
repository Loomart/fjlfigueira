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
npm run dev                       # http://localhost:3000
```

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
| `npm run importar` | Carga inicial de artigos |

## Estrutura

```
src/db/schema.ts          tabelas: categorias, artigos, movimentos_stock
src/lib/importacao/       leitura da exportação, regras do site, curadoria e importação
src/lib/catalogo.ts       consultas do catálogo (filtro por categoria e ordenação)
src/app/page.tsx          catálogo público
scripts/                  linha de comandos (importação)
dados-exemplo/            ficheiros CSV de exemplo, com dados genéricos
drizzle/                  migrações da base de dados
```
