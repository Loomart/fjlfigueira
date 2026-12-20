"use client";

import { useEffect } from "react";

/**
 * Guarda a posição da página (e das filas horizontais marcadas com
 * `data-memoria-scroll`) e repõe-na ao voltar atrás ou avançar no histórico.
 * O navegador nem sempre o faz sozinho, sobretudo no Safari do iPhone,
 * porque a página ainda está a ser desenhada quando ele tenta repor.
 */

type Posicao = { y: number; filas: number[] };

const PREFIXO = "posicao:";
const TEMPO_MAXIMO = 2500;

function chave() {
  return PREFIXO + location.pathname + location.search;
}

function filas() {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-memoria-scroll]"));
}

function guardar() {
  try {
    const posicao: Posicao = { y: window.scrollY, filas: filas().map((f) => f.scrollLeft) };
    sessionStorage.setItem(chave(), JSON.stringify(posicao));
  } catch {
    // Sem sessionStorage (modo privado antigo): simplesmente não se guarda.
  }
}

function ler(): Posicao | null {
  try {
    const texto = sessionStorage.getItem(chave());
    return texto ? (JSON.parse(texto) as Posicao) : null;
  } catch {
    return null;
  }
}

export function MemoriaScroll() {
  useEffect(() => {
    let pendente: number | null = null;
    let cancelar: (() => void) | null = null;

    const aoRolar = () => {
      if (pendente !== null) return;
      pendente = window.setTimeout(() => {
        pendente = null;
        guardar();
      }, 150);
    };

    // Guarda já no clique, antes de a navegação mudar o endereço.
    const aoClicar = () => guardar();

    const repor = () => {
      cancelar?.();
      const alvo = ler();
      if (!alvo) return;
      const inicio = performance.now();
      let parado = false;
      const parar = () => {
        parado = true;
        window.removeEventListener("touchstart", parar);
        window.removeEventListener("wheel", parar);
      };
      window.addEventListener("touchstart", parar, { passive: true });
      window.addEventListener("wheel", parar, { passive: true });
      cancelar = parar;

      const tentar = () => {
        if (parado) return;
        const alturaChega = document.documentElement.scrollHeight - window.innerHeight >= alvo.y - 2;
        if (alturaChega) {
          window.scrollTo(0, alvo.y);
          filas().forEach((f, i) => {
            if (alvo.filas[i] !== undefined) f.scrollLeft = alvo.filas[i];
          });
        }
        const chegou = Math.abs(window.scrollY - alvo.y) < 3;
        if ((!chegou || performance.now() - inicio < 400) && performance.now() - inicio < TEMPO_MAXIMO) {
          requestAnimationFrame(tentar);
        } else {
          parar();
        }
      };
      requestAnimationFrame(tentar);
    };

    window.addEventListener("scroll", aoRolar, { passive: true });
    document.addEventListener("scroll", aoRolar, { passive: true, capture: true });
    document.addEventListener("click", aoClicar, { capture: true });
    window.addEventListener("pagehide", guardar);
    window.addEventListener("popstate", repor);
    // Também ao voltar de outro site ou ao recarregar (só nesses casos).
    const aoMostrar = (e: PageTransitionEvent) => {
      const tipo = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
      if (e.persisted || tipo === "back_forward" || tipo === "reload") repor();
    };
    window.addEventListener("pageshow", aoMostrar);
    const tipoInicial = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
      ?.type;
    if (tipoInicial === "back_forward" || tipoInicial === "reload") repor();
    return () => {
      window.removeEventListener("scroll", aoRolar);
      document.removeEventListener("scroll", aoRolar, { capture: true });
      document.removeEventListener("click", aoClicar, { capture: true });
      window.removeEventListener("pagehide", guardar);
      window.removeEventListener("popstate", repor);
      window.removeEventListener("pageshow", aoMostrar);
      cancelar?.();
      if (pendente !== null) window.clearTimeout(pendente);
    };
  }, []);

  return null;
}
