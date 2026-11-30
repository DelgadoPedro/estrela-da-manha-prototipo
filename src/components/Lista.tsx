import { useId } from 'react';
import type { ReactNode } from 'react';
import { Icone } from './Icone';
import type { NomeIcone } from './icones';

export function CampoBusca({ valor, onChange, placeholder, rotulo, inputRef }: { valor: string; onChange: (v: string) => void; placeholder: string; rotulo?: string; inputRef?: any }) {
  return (
    <label className="campo-busca">
      <Icone nome="buscar" tam={22} />
      <input ref={inputRef} type="search" aria-label={rotulo ?? placeholder} placeholder={placeholder} value={valor} onChange={e => onChange(e.target.value)} />
    </label>
  );
}
export function Filtro({ rotulo, valor, opcoes, onChange, padrao }: { rotulo: string; valor: string; opcoes: string[]; onChange: (v: string) => void; padrao: string }) {
  const id = useId();
  return (
    <div className={`filtro ${valor !== padrao ? 'aplicado' : ''}`}>
      <label htmlFor={id}>{rotulo}:</label>
      <b>{valor}</b>
      <Icone nome="abaixo" tam={18} />
      <select id={id} value={valor} onChange={e => onChange(e.target.value)}>
        {opcoes.map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}
export function Abas({ abas, atual, onChange, rotulo, prefixoId }: { abas: { id: string; nome: string; tag?: ReactNode }[]; atual: string; onChange: (id: string) => void; rotulo: string; prefixoId?: string }) {
  const irPara = (el: HTMLElement, idx: number) => {
    const alvo = abas[idx];
    if (!alvo) return;
    onChange(alvo.id);
    const botoes = el.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    botoes?.[idx]?.focus();
  };
  return (
    <div className="abas" role="tablist" aria-label={rotulo}>
      {abas.map((a, i) => (
        <button key={a.id} id={prefixoId ? `${prefixoId}-aba-${a.id}` : undefined} type="button" role="tab"
          aria-selected={a.id === atual} aria-controls={prefixoId ? `${prefixoId}-painel` : undefined}
          tabIndex={a.id === atual ? 0 : -1}
          className={a.id === atual ? 'ativa' : ''}
          onClick={() => onChange(a.id)}
          onKeyDown={e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); irPara(e.currentTarget, (i + 1) % abas.length); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(e.currentTarget, (i - 1 + abas.length) % abas.length); }
            else if (e.key === 'Home') { e.preventDefault(); irPara(e.currentTarget, 0); }
            else if (e.key === 'End') { e.preventDefault(); irPara(e.currentTarget, abas.length - 1); }
          }}>
          {a.nome}{a.tag}
        </button>
      ))}
    </div>
  );
}
export function CaixaAviso({ tipo = 'dica', icone, titulo, texto, acao }: { tipo?: 'dica' | 'pendencia' | 'sucesso' | 'inativo'; icone?: NomeIcone; titulo?: string; texto?: ReactNode; acao?: ReactNode }) {
  return (
    <div className={`caixa-aviso ${tipo}`}>
      {icone && <Icone nome={icone} />}
      <div>{titulo && <strong>{titulo}</strong>}{texto && <span>{texto}</span>}</div>
      {acao}
    </div>
  );
}
export function SalvoAuto() {
  return <span className="salvo-auto"><Icone nome="feito" tam={18} />Tudo salvo automaticamente</span>;
}
export function IndicadorEtapas({ etapas, atual }: { etapas: string[]; atual: number }) {
  return (
    <ol className="etapas" aria-label="Etapas">
      {etapas.map((e, i) => {
        const n = i + 1;
        const est = n < atual ? 'feita' : n === atual ? 'atual' : 'proxima';
        return (
          <li key={e} className={est} aria-current={n === atual ? 'step' : undefined}>
            <span className="circulo">{n < atual ? <Icone nome="feito" tam={18} largura={2.6} /> : n}</span>
            <span className="nome">{e}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Linha de tabela que abre o item ao clicar em qualquer lugar fora da caixa de seleção (Think Aloud: a caixa era confundida com "abrir"). */
export function cliqueLinha(abrir: () => void) {
  return {
    onClick: (e: { target: EventTarget }) => { if (!(e.target as HTMLElement).closest('a, button, input, label, .col-sel, .info-pend')) abrir(); },
  };
}
