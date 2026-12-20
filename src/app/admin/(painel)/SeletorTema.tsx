"use client";

import { useState } from "react";
import { Icone, type NomeIcone } from "@/components/Icone";
import { COOKIE_TEMA, type Tema } from "./tema";
import styles from "./painel.module.css";

const OPCOES: [Tema, string, NomeIcone][] = [
  ["claro", "Claro", "sol"],
  ["escuro", "Escuro", "lua"],
  ["pastel", "Pastel", "paleta"],
];

/** Aplica o tema ao painel e guarda-o num cookie durante um ano. */
function aplicarTema(tema: Tema) {
  const painel = document.querySelector<HTMLElement>("[data-tema]");
  if (painel) painel.dataset.tema = tema;
  document.cookie = `${COOKIE_TEMA}=${tema}; path=/admin; max-age=31536000; samesite=lax`;
}

/** Escolha do tema da gestão: muda logo o painel e guarda a escolha durante um ano. */
export function SeletorTema({ inicial }: { inicial: Tema }) {
  const [tema, setTema] = useState(inicial);

  function escolher(novo: Tema) {
    setTema(novo);
    aplicarTema(novo);
  }

  return (
    <div className={styles.temas} role="group" aria-label="Tema da gestão" data-guia="tema">
      {OPCOES.map(([valor, nome, icone]) => (
        <button key={valor} type="button" aria-pressed={tema === valor} onClick={() => escolher(valor)}>
          <Icone nome={icone} tamanho={16} />
          {nome}
        </button>
      ))}
    </div>
  );
}
