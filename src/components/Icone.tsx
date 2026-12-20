/**
 * Ícones de linha simples (24×24, traço de 2 px), desenhados à mão para não
 * acrescentar dependências. Herdam a cor do texto.
 */
const CAMINHOS = {
  procurar: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  carrinho: (
    <>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
      <path d="M2.5 3h2.6l2.4 12.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 7H6" />
    </>
  ),
  camiao: (
    <>
      <path d="M3 6h11v10H3z" />
      <path d="M14 9h4l3 3.5V16h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  loja: (
    <>
      <path d="M4 10v10h16V10" />
      <path d="M3 10 5 4h14l2 6c0 1.4-1.2 2.5-2.6 2.5S15.8 11.4 15.8 10c0 1.4-1.2 2.5-2.6 2.5h-2.4c-1.4 0-2.6-1.1-2.6-2.5 0 1.4-1.2 2.5-2.6 2.5S3 11.4 3 10Z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  telemovel: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  escudo: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="12.5" rx="1.5" />
      <path d="M8 21h8M12 16.5V21" />
    </>
  ),
  caneta: (
    <>
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      <path d="m14.5 5.5 3 3" />
    </>
  ),
  livro: (
    <>
      <path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2Zm0 0A2 2 0 0 0 6 22h14" />
      <path d="M9 7h7" />
    </>
  ),
  cadeira: (
    <>
      <path d="M7 3h10v8H7z" />
      <path d="M5 11h14v3H5z" />
      <path d="M12 14v4M7 21l5-3 5 3" />
    </>
  ),
  casa: (
    <>
      <path d="m3 10.5 9-7 9 7" />
      <path d="M5 9v11h14V9" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  grelha: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </>
  ),
  caixaRegistadora: (
    <>
      <rect x="3" y="11" width="18" height="9" rx="1.5" />
      <path d="M6 11V5h8v6M14 7h4v4" />
      <path d="M7 15h2M11 15h2M15 15h2" />
    </>
  ),
  recibo: (
    <>
      <path d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  caixa: (
    <>
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5Z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </>
  ),
  etiqueta: (
    <>
      <path d="M3 12.2V4a1 1 0 0 1 1-1h8.2l8.6 8.6a1.5 1.5 0 0 1 0 2.1l-7.1 7.1a1.5 1.5 0 0 1-2.1 0Z" />
      <circle cx="7.5" cy="7.5" r="1.3" />
    </>
  ),
  camadas: (
    <>
      <path d="m12 3 9 5-9 5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  lista: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  sair: (
    <>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l-5-5 5-5M5 12h11" />
    </>
  ),
  externo: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </>
  ),
  ajuda: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6" />
      <path d="M12 17h.01" />
    </>
  ),
  utilizador: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.1.8 3.5 2.7 3.5 5.4" />
    </>
  ),
  telefone: (
    <path d="M5 3h3.5l1.7 4.5-2.2 1.4a11 11 0 0 0 7.1 7.1l1.4-2.2L21 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m3.5 6 8.5 7 8.5-7" />
    </>
  ),
  imagem: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9.5" r="1.8" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  seta: <path d="M5 12h14m-6-6 6 6-6 6" />,
  alerta: (
    <>
      <path d="M12 3 2 20h20Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  cadeado: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    </>
  ),
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  lua: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  paleta: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z" />
      <path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01" />
    </>
  ),
  // Subcategorias
  rato: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="6" />
      <path d="M12 3v6M6 9h12" />
    </>
  ),
  disco: (
    <>
      <rect x="3" y="7" width="18" height="10" rx="2" />
      <path d="M7 12h4M16.5 12h.01" />
    </>
  ),
  cabo: (
    <>
      <path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0Z" />
      <path d="M12 16v5" />
    </>
  ),
  portatil: (
    <>
      <rect x="4.5" y="4.5" width="15" height="10.5" rx="1.5" />
      <path d="M2 19h20l-1.5-4h-17Z" />
    </>
  ),
  tinteiro: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
  impressora: (
    <>
      <path d="M7 9V3h10v6" />
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 14h10v7H7zM17.5 12h.01" />
    </>
  ),
  teclado: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
    </>
  ),
  wifi: (
    <>
      <path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0" />
      <path d="M12 19.5h.01" />
    </>
  ),
  pasta: <path d="M3 6a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  papel: (
    <>
      <path d="M6 2.5h8.5L19 7v14.5H6Z" />
      <path d="M14 2.5V7h5M9 12h7M9 16h7" />
    </>
  ),
  clipe: <path d="M16 7.5 9 14.5a2 2 0 0 0 3 3l7.5-7.5a4 4 0 0 0-6-6L6 11.5a6 6 0 0 0 8.5 8.5L20 14.5" />,
  lapis: (
    <>
      <path d="m15 4 5 5L9 20H4v-5Z" />
      <path d="m12.5 6.5 5 5" />
    </>
  ),
  regua: (
    <>
      <path d="M3 21V3l18 18Z" />
      <path d="M7 17v-4l4 4ZM3 8h2M3 12h2M3 16h2" />
    </>
  ),
  mochila: (
    <>
      <path d="M5 10a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z" />
      <path d="M9 5V3.5h6V5M8 14h8v4H8z" />
    </>
  ),
  tesoura: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.5 7.5 20 18M8.5 16.5 20 6" />
    </>
  ),
  estante: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M4 9h16M4 15h16M8 6v0M7 12h3M13 18h3" />
    </>
  ),
  mesa: (
    <>
      <path d="M2.5 8h19" />
      <path d="M5 8v12M19 8v12M5 13h14" />
    </>
  ),
  sofa: (
    <>
      <path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
      <path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3ZM5 18v2M19 18v2" />
    </>
  ),
  quadro: (
    <>
      <rect x="3" y="3.5" width="18" height="12.5" rx="1" />
      <path d="M8 16l-2 5M16 16l2 5M7 8h6M7 11h9" />
    </>
  ),
} as const;

export type NomeIcone = keyof typeof CAMINHOS;

export function Icone({ nome, tamanho = 18, className }: { nome: NomeIcone; tamanho?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {CAMINHOS[nome]}
    </svg>
  );
}

/** Ícone próprio de cada subcategoria; cai no da categoria principal se não houver. */
const ICONES_SUBCATEGORIA: [string, NomeIcone][] = [
  ["acessorios", "rato"],
  ["armazenamento", "disco"],
  ["cabos", "cabo"],
  ["computadores", "portatil"],
  ["consumiveis", "tinteiro"],
  ["impressoras", "impressora"],
  ["monitores", "monitor"],
  ["perifericos", "teclado"],
  ["redes", "wifi"],
  ["arquivo", "pasta"],
  ["escrita-e-correcao", "caneta"],
  ["papel", "papel"],
  ["material-de-escritorio-secretaria", "clipe"],
  ["cadernos", "livro"],
  ["escrita-e-desenho", "lapis"],
  ["geometria", "regua"],
  ["mochilas", "mochila"],
  ["trabalhos-manuais", "tesoura"],
  ["armarios", "estante"],
  ["cadeiras-e-cadeiroes", "cadeira"],
  ["secretarias-e-mesas", "mesa"],
  ["descanso", "sofa"],
  ["arrumacao", "estante"],
  ["mesas-e-cadeiras", "mesa"],
  ["quadros", "quadro"],
];

export function iconeSubcategoria(slug: string): NomeIcone {
  const t = slug.toLowerCase();
  const encontrado = ICONES_SUBCATEGORIA.find(([parte]) => t.includes(parte));
  return encontrado ? encontrado[1] : iconeCategoria(t);
}

/** Ícone para uma categoria principal, escolhido pelo nome. */
export function iconeCategoria(nomeOuSlug: string): NomeIcone {
  const t = nomeOuSlug.toLowerCase();
  if (t.includes("mobili")) return "cadeira";
  if (t.includes("inform")) return "monitor";
  if (t.includes("escolar")) return "livro";
  if (t.includes("escrit")) return "caneta";
  if (t.includes("lar") || t.includes("hotel")) return "casa";
  return "etiqueta";
}
