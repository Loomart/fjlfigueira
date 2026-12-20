"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Icone } from "@/components/Icone";
import { deveAbrirSozinho, lerEstado, posicionarCartao, type Posicao, type Retangulo } from "./logica";
import styles from "./Guia.module.css";

export interface PassoGuia {
  /** Valor do atributo data-guia do elemento a mostrar. Sem alvo, o cartão fica ao centro. */
  alvo?: string;
  titulo: string;
  texto: string;
}

interface Props {
  /** Nome do guia, para guardar a escolha da pessoa (por exemplo "gestao" ou "loja"). */
  id: string;
  passos: PassoGuia[];
  /** Páginas onde o guia abre sozinho na primeira visita. */
  abrirSozinhoEm: string[];
  /** Texto do botão que volta a abrir o guia. */
  rotulo: string;
  classeBotao?: string;
  /** Mostrar o ícone de ajuda no botão. */
  comIcone?: boolean;
}

const eventoAbrir = (id: string) => `guia:${id}:abrir`;
const chaveLocal = (id: string) => `guia:${id}`;
const chaveSessao = (id: string) => `guia:${id}:adiado`;

function guardar(armazem: "local" | "sessao", chave: string, valor: string) {
  try {
    (armazem === "local" ? localStorage : sessionStorage).setItem(chave, valor);
  } catch {
    // Navegação privada ou armazenamento cheio: o guia funciona na mesma, só não se lembra.
  }
}

function ler(armazem: "local" | "sessao", chave: string): string | null {
  try {
    return (armazem === "local" ? localStorage : sessionStorage).getItem(chave);
  } catch {
    return null;
  }
}

/** Elemento visível com este data-guia (o mesmo nome pode existir em mais do que um sítio). */
function encontrarAlvo(alvo: string | undefined): HTMLElement | null {
  if (!alvo) return null;
  const candidatos = document.querySelectorAll<HTMLElement>(`[data-guia="${alvo}"]`);
  for (const el of candidatos) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/**
 * Guia passo a passo: escurece o ecrã, realça um elemento de cada vez e
 * explica-o num cartão. Abre sozinho na primeira visita; tem "Ver mais tarde",
 * "Não mostrar mais" e um botão para o rever sempre que se quiser.
 */
export function Guia({ id, passos, abrirSozinhoEm, rotulo, classeBotao, comIcone = true }: Props) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const [passo, setPasso] = useState(0);
  const [retangulo, setRetangulo] = useState<Retangulo | null>(null);
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const cartaoRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);

  // Primeira visita: abre sozinho, com um pequeno atraso para a página se compor.
  useEffect(() => {
    if (!abrirSozinhoEm.includes(caminho)) return;
    const guardado = lerEstado(ler("local", chaveLocal(id)));
    const adiado = ler("sessao", chaveSessao(id)) === "1";
    if (!deveAbrirSozinho(guardado, adiado)) return;
    const t = setTimeout(() => {
      setPasso(0);
      setAberto(true);
    }, 700);
    return () => clearTimeout(t);
  }, [abrirSozinhoEm, caminho, id]);

  // Outros botões da página (por exemplo no rodapé) podem abrir este guia.
  useEffect(() => {
    const abrirPorEvento = () => {
      setPasso(0);
      setAberto(true);
    };
    window.addEventListener(eventoAbrir(id), abrirPorEvento);
    return () => window.removeEventListener(eventoAbrir(id), abrirPorEvento);
  }, [id]);

  const atual = passos[passo];

  const medir = useCallback(() => {
    if (!aberto || !atual) return;
    const el = encontrarAlvo(atual.alvo);
    const r = el?.getBoundingClientRect();
    const ret = r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
    setRetangulo(ret);
    const cartao = cartaoRef.current;
    if (cartao) {
      setPosicao(
        posicionarCartao(ret, { width: cartao.offsetWidth, height: cartao.offsetHeight }, { width: window.innerWidth, height: window.innerHeight }),
      );
    }
  }, [aberto, atual]);

  // Em cada passo: trazer o elemento para o ecrã e medir.
  useLayoutEffect(() => {
    if (!aberto || !atual) return;
    const el = encontrarAlvo(atual.alvo);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const quadro = requestAnimationFrame(medir);
    // Medir outra vez depois de o navegador acabar de deslocar a página.
    const t = setTimeout(medir, 350);
    return () => {
      cancelAnimationFrame(quadro);
      clearTimeout(t);
    };
  }, [aberto, atual, medir]);

  useEffect(() => {
    if (!aberto) return;
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [aberto, medir]);

  useEffect(() => {
    if (aberto) cartaoRef.current?.focus();
  }, [aberto, passo]);

  const fechar = useCallback(
    (escolha: "mais-tarde" | "nunca" | "concluido") => {
      if (escolha === "mais-tarde") guardar("sessao", chaveSessao(id), "1");
      else guardar("local", chaveLocal(id), escolha);
      setAberto(false);
      setPosicao(null);
      botaoRef.current?.focus();
    },
    [id],
  );

  const ultimo = passo === passos.length - 1;
  const avancar = useCallback(() => (ultimo ? fechar("concluido") : setPasso((p) => p + 1)), [ultimo, fechar]);
  const recuar = useCallback(() => setPasso((p) => Math.max(0, p - 1)), []);

  useEffect(() => {
    if (!aberto) return;
    const teclas = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar("mais-tarde");
      else if (e.key === "ArrowRight") avancar();
      else if (e.key === "ArrowLeft") recuar();
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  }, [aberto, avancar, recuar, fechar]);

  const abrir = () => {
    setPasso(0);
    setAberto(true);
  };

  return (
    <>
      <button ref={botaoRef} type="button" className={classeBotao} onClick={abrir} data-guia={`${id}-botao`}>
        {comIcone && <Icone nome="ajuda" tamanho={16} />}
        {rotulo}
      </button>
      {aberto &&
        atual &&
        createPortal(
          <div className={styles.guia}>
            {/* Bloqueia cliques na página enquanto o guia está aberto. */}
            <div className={`${styles.veu} ${retangulo ? "" : styles.veuEscuro}`} aria-hidden="true" />
            {retangulo && (
              <div
                className={styles.realce}
                aria-hidden="true"
                style={{
                  top: retangulo.top - 6,
                  left: retangulo.left - 6,
                  width: retangulo.width + 12,
                  height: retangulo.height + 12,
                }}
              />
            )}
            <div
              ref={cartaoRef}
              className={styles.cartao}
              role="dialog"
              aria-modal="true"
              aria-labelledby="guia-titulo"
              aria-describedby="guia-texto"
              tabIndex={-1}
              style={posicao ? { top: posicao.top, left: posicao.left } : { visibility: "hidden" }}
            >
              <div className={styles.topo}>
                <span className={styles.contagem}>
                  Passo {passo + 1} de {passos.length}
                </span>
                <button type="button" className={styles.fechar} onClick={() => fechar("mais-tarde")} aria-label="Fechar e ver mais tarde">
                  ×
                </button>
              </div>
              <h2 id="guia-titulo" className={styles.titulo}>
                {atual.titulo}
              </h2>
              <p id="guia-texto" className={styles.texto}>
                {atual.texto}
              </p>
              <div className={styles.pontos} aria-hidden="true">
                {passos.map((_, i) => (
                  <span key={i} className={i === passo ? styles.pontoAtual : undefined} />
                ))}
              </div>
              <div className={styles.navegacao}>
                {passo > 0 ? (
                  <button type="button" onClick={recuar}>
                    Anterior
                  </button>
                ) : (
                  <button type="button" onClick={() => fechar("mais-tarde")}>
                    Ver mais tarde
                  </button>
                )}
                <button type="button" className="principal" onClick={avancar}>
                  {ultimo ? "Concluir" : passo === 0 ? "Começar" : "Seguinte"}
                </button>
              </div>
              <button type="button" className={styles.nunca} onClick={() => fechar("nunca")}>
                Não mostrar mais
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Botão extra que abre um guia já presente na página (sem o duplicar). */
export function BotaoAbrirGuia({ id, rotulo, className }: { id: string; rotulo: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(eventoAbrir(id)))}>
      {rotulo}
    </button>
  );
}
