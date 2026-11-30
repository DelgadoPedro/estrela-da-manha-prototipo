import { useEffect, useId, useRef, useState } from 'react';
import type { Modalidade, StatusAluno } from '../data/tipos';
import { CURTO_MODALIDADE } from '../data/tipos';
import { Icone } from './Icone';

/** Botão (i) que mostra o que está pendente ao passar o mouse ou ao clicar (avaliação heurística, item 11). */
export function InfoPendencias({ itens, nome }: { itens: string[]; nome: string }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const caixa = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);
  if (!itens.length) return null;
  return (
    <span className="info-pend" ref={caixa}
      onMouseEnter={() => setAberto(true)}
      onMouseLeave={() => setAberto(false)}
      onFocus={() => setAberto(true)}
      onBlur={e => { if (!caixa.current?.contains(e.relatedTarget as Node | null)) setAberto(false); }}>
      <button type="button" className="info-pend-botao" aria-expanded={aberto} aria-controls={id} aria-describedby={aberto ? id : undefined} aria-label={`O que está pendente para ${nome}`} onClick={e => { e.stopPropagation(); setAberto(!aberto); }}>
        <Icone nome="info" tam={18} />
      </button>
      {aberto && (
        <span className="info-pend-caixa" id={id} role="tooltip">
          <b>Falta para completar</b>
          <span className="info-pend-lista">{itens.map(i => <span key={i}>{i}</span>)}</span>
        </span>
      )}
    </span>
  );
}

/** Botão (?) que explica uma ação ao passar o mouse, focar ou clicar (Think Aloud, itens 45 e 48; Acessibilidade, item 3). */
export function DicaAjuda({ rotulo, titulo, texto, alinhar = 'direita', posicao = 'baixo' }: { rotulo: string; titulo?: string; texto: string; alinhar?: 'esquerda' | 'direita'; posicao?: 'baixo' | 'cima' }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const caixa = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);
  return (
    <span className="dica-ajuda" ref={caixa}
      onMouseEnter={() => setAberto(true)}
      onMouseLeave={() => setAberto(false)}
      onFocus={() => setAberto(true)}
      onBlur={e => { if (!caixa.current?.contains(e.relatedTarget as Node | null)) setAberto(false); }}>
      <button type="button" className="dica-ajuda-botao" aria-expanded={aberto} aria-controls={id} aria-describedby={aberto ? id : undefined} aria-label={rotulo} onClick={e => { e.stopPropagation(); setAberto(!aberto); }}>
        <Icone nome="ajuda" tam={18} />
      </button>
      {aberto && (
        <span className={`dica-ajuda-caixa ${alinhar} ${posicao}`} id={id} role="tooltip">
          {titulo && <b>{titulo}</b>}
          <span>{texto}</span>
        </span>
      )}
    </span>
  );
}

export function EtiquetaModalidade({ m, texto }: { m: Modalidade; texto?: string }) {
  return <span className={`etiqueta etiqueta-${m}`}><i />{texto ?? CURTO_MODALIDADE[m]}</span>;
}
export function EtiquetaStatus({ status }: { status: StatusAluno | 'Ativa' | 'Inativa' }) {
  const c = status === 'Ativo' || status === 'Ativa' ? 'ativo' : status === 'Pendente' ? 'pendente' : 'inativo';
  return <span className={`etiqueta etiqueta-${c} pilula`}><i />{status}</span>;
}
export function EtiquetaPendente({ texto = 'Pendente' }: { texto?: string }) {
  return <span className="etiqueta etiqueta-pendente pilula"><i />{texto}</span>;
}
