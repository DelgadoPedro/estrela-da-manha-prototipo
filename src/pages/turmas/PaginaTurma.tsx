import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { BarraCaminho, Pagina } from '../../components/Layout';
import { Botao } from '../../components/Botao';
import { Abas } from '../../components/Lista';
import { DicaAjuda, EtiquetaModalidade, EtiquetaStatus } from '../../components/Etiqueta';
import { BotoesJanela, JanelaConfirmacao } from '../../components/Janela';
import { CampoBusca, CaixaAviso } from '../../components/Lista';
import { CaixaSelecao } from '../../components/Campo';
import { Icone } from '../../components/Icone';
import { FILTROS, JanelaDesativarTurmas, JanelaRemoverTurma, alunosDaTurma, comTitulo, horariosTexto, semTitulo } from './comum';
import { JanelaGerar, useGerar } from '../relatorios/comum';
import { datasDeAula, frequenciaAluno } from '../../data/turmas';
import { hoje, horaAgora, idadeTexto, nomeDia, nomeDiaMin, ordemData, siglaDia } from '../../utils/datas';
import { NOME_MODALIDADE } from '../../data/tipos';
import type { Aluno, Marca, Turma } from '../../data/tipos';
import { turmaPrincipal } from '../alunos/comum';

const ABAS = [{ id: 'chamada', nome: 'Chamada' }, { id: 'alunos', nome: 'Alunos' }, { id: 'frequencia', nome: 'Frequência' }, { id: 'dados', nome: 'Dados' }];

function datasDaTurma(t: Turma) {
  const set = new Set([...datasDeAula(t, 7), ...Object.keys(t.chamadas), hoje()]);
  return [...set].sort((a, b) => ordemData(b) - ordemData(a));
}

function contar(t: Turma, data: string, alunos: Aluno[]) {
  const dia = t.chamadas[data] ?? {};
  let p = 0, f = 0, j = 0;
  for (const a of alunos) { const m = dia[a.id]?.m; if (m === 'P') p++; if (m === 'F') f++; if (m === 'J') j++; }
  return { p, f, j, sem: alunos.length - p - f - j };
}

type DiaChamada = Record<string, { m: Marca; motivo?: string }>;
function clonarDia(dia?: DiaChamada): DiaChamada | undefined {
  if (!dia || !Object.keys(dia).length) return undefined;
  const out: DiaChamada = {};
  for (const [k, v] of Object.entries(dia)) out[k] = v.motivo !== undefined ? { m: v.m, motivo: v.motivo } : { m: v.m };
  return out;
}
function clonarChamadas(chamadas: Turma['chamadas']): Record<string, DiaChamada> {
  const out: Record<string, DiaChamada> = {};
  for (const [data, dia] of Object.entries(chamadas)) {
    const copia = clonarDia(dia);
    if (copia) out[data] = copia;
  }
  return out;
}
function diaIgual(a?: DiaChamada, b?: DiaChamada) {
  const ka = Object.keys(a ?? {}), kb = Object.keys(b ?? {});
  if (ka.length !== kb.length) return false;
  return ka.every(k => a![k]?.m === b?.[k]?.m && (a![k]?.motivo ?? '') === (b?.[k]?.motivo ?? ''));
}

function AbaChamada({ t, alunos, data, setData, inicial }: { t: Turma; alunos: Aluno[]; data: string; setData: (d: string) => void; inicial?: DiaChamada }) {
  const { d } = useStore();
  const dia = t.chamadas[data] ?? {};
  const c = contar(t, data, alunos);
  const alterou = !diaIgual(dia, inicial);
  // Think Aloud: faltava ver que a marcação foi salva e perceber quando a aula escolhida não é a de hoje.
  const [salvo, setSalvo] = useState<{ n: number; texto: string } | null>(null);
  const [limpar, setLimpar] = useState(false);
  const [desfazer, setDesfazer] = useState(false);
  const ehHoje = data === hoje();
  const NOMES: Record<Marca, string> = { P: 'Presença', F: 'Falta', J: 'Falta justificada' };
  const marcar = (a: Aluno, m: Marca) => {
    const tirar = dia[a.id]?.m === m;
    d({ t: 'marcarChamada', turmaId: t.id, data, alunoId: a.id, marca: tirar ? null : m });
    setSalvo(x => ({ n: (x?.n ?? 0) + 1, texto: `${tirar ? 'Marcação de' : `${NOMES[m]} de`} ${a.nome.split(' ')[0]} ${tirar ? 'desfeita' : 'salva'} às ${horaAgora()}` }));
  };
  return (
    <div className="aba-chamada">
      <div className="chamada-topo">
        <div className={`select-caixa select-aula ${ehHoje ? 'hoje' : 'outro-dia'}`}>
          <select aria-label="Dia da aula" aria-describedby="aviso-dia" className="caixa" value={data} onChange={e => { setData(e.target.value); setSalvo(null); }}>
            {datasDaTurma(t).map(x => <option key={x} value={x}>Aula de {nomeDiaMin(x)}, {x}{x === hoje() ? ' (hoje)' : ''}</option>)}
          </select>
          <Icone nome="abaixo" />
        </div>
        <p className="chamada-resumo" role="status">Presentes {c.p} · Faltas {c.f} · Justificadas {c.j} · Sem marcar {c.sem}</p>
        <span className="botao-com-dica">
          <Botao tipo="secundario" onClick={() => { d({ t: 'marcarTodos', turmaId: t.id, data, ids: alunos.map(a => a.id) }); setSalvo(x => ({ n: (x?.n ?? 0) + 1, texto: `Presenças salvas às ${horaAgora()}` })); }}>Marcar todos presentes</Botao>
          <DicaAjuda rotulo="Como funciona marcar todos presentes" titulo="Marcar todos presentes" texto="Começa marcando como presente quem ainda está sem resposta. Depois você pode continuar editando e marcar faltas ou faltas justificadas normalmente." />
        </span>
      </div>
      <div id="aviso-dia" className={`aviso-dia ${ehHoje ? 'hoje' : 'outro-dia'}`}>
        <Icone nome={ehHoje ? 'feito' : 'alerta'} tam={18} />
        {ehHoje ? <span>Chamada da aula de <b>hoje</b>, {data}.</span> : <span>Atenção: esta é a aula de <b>{nomeDiaMin(data)}, {data}</b>, não a de hoje ({hoje()}).</span>}
        <span className="espaco" />
        <span className={`salvo-agora ${salvo ? 'mostrar' : ''}`} key={salvo?.n} role="status">{salvo ? <><Icone nome="feito" tam={16} />{salvo.texto}</> : <><Icone nome="feito" tam={16} />Tudo salvo automaticamente</>}</span>
      </div>
      <div className="chamada-lista">
        {alunos.map(a => {
          const r = dia[a.id];
          return (
            <div className="chamada-linha" key={a.id}>
              <div className="chamada-principal">
                <strong id={`ch-${a.id}`}>{a.nome}</strong>
                <div className="marcas-chamada" role="group" aria-labelledby={`ch-${a.id}`}>
                  <button type="button" aria-pressed={r?.m === 'P'} className={r?.m === 'P' ? 'p' : ''} onClick={() => marcar(a, 'P')}>Presente</button>
                  <button type="button" aria-pressed={r?.m === 'F'} className={r?.m === 'F' ? 'f' : ''} onClick={() => marcar(a, 'F')}>Falta</button>
                  <button type="button" aria-pressed={r?.m === 'J'} className={r?.m === 'J' ? 'j' : ''} onClick={() => marcar(a, 'J')}>Falta justificada</button>
                </div>
              </div>
              {r?.m === 'J' && <input className="caixa motivo-falta" aria-label={`Motivo da falta de ${a.nome}`} value={r.motivo ?? ''} onChange={e => d({ t: 'motivoChamada', turmaId: t.id, data, alunoId: a.id, motivo: e.target.value })} />}
            </div>
          );
        })}
        <div className="chamada-fim">
          <span><Icone nome="feito" tam={18} />Tudo salvo. Não precisa apertar nenhum botão para salvar.</span>
          <span className="dica-desfazer">
            {alterou
              ? <>Marcou errado? <button type="button" className="link-texto" onClick={() => setDesfazer(true)}>Clique aqui para desfazer suas alterações e voltar ao estado inicial.</button></>
              : 'Marcou errado? Clique de novo na opção para desmarcar.'}
          </span>
          <span className="espaco" />
          <Botao tipo="discreto" icone="lixeira" disabled={c.sem === alunos.length} onClick={() => setLimpar(true)}>Limpar chamada deste dia</Botao>
        </div>
      </div>
      {desfazer && (
        <JanelaConfirmacao titulo={`Desfazer alterações de ${data}?`} texto="A chamada deste dia volta exatamente para como estava quando você abriu a tela." icone="alerta" fechar={() => setDesfazer(false)}>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setDesfazer(false)}>Voltar</Botao>
            <Botao largo onClick={() => { d({ t: 'restaurarChamada', turmaId: t.id, data, dia: clonarDia(inicial) }); setDesfazer(false); setSalvo(x => ({ n: (x?.n ?? 0) + 1, texto: `Alterações de ${data} desfeitas às ${horaAgora()}` })); }}>Desfazer alterações</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
      {limpar && (
        <JanelaConfirmacao titulo={`Limpar a chamada de ${data}?`} texto="Todas as marcações desse dia somem e os alunos voltam para sem marcar." icone="lixeira" perigo fechar={() => setLimpar(false)}>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setLimpar(false)}>Voltar</Botao>
            <Botao tipo="perigo-cheio" largo onClick={() => { d({ t: 'limparChamada', turmaId: t.id, data }); setLimpar(false); setSalvo(x => ({ n: (x?.n ?? 0) + 1, texto: `Chamada de ${data} limpa` })); }}>Limpar chamada</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
    </div>
  );
}

function SeloFreq({ f }: { f: number | null }) {
  if (f === null) return <>Sem aulas</>;
  return <>{f}%{f < 70 ? <span className="selo-baixa">Baixa</span> : f < 80 ? <span className="selo-atencao">Atenção</span> : null}</>;
}

function AbaAlunos({ t, alunos, tirar, saude }: { t: Turma; alunos: Aluno[]; tirar: (a: Aluno) => void; saude: () => void }) {
  const livres = t.vagas - alunos.length;
  return (
    <div className="aba-alunos">
      <div className="alunos-topo"><strong>{alunos.length} {alunos.length === 1 ? 'aluno' : 'alunos'} na turma · {livres} {livres === 1 ? 'vaga livre' : 'vagas livres'}</strong><span>A frequência não conta as faltas justificadas.</span><span className="espaco" /><Botao tipo="secundario" icone="saude" onClick={saude}>Alergias da turma</Botao></div>
      <div className="lista-rola">
        <table className="tabela-leve">
          <thead><tr><th>Aluno</th><th>Alergia ou condição de saúde</th><th style={{ width: 200 }}>Frequência</th><th style={{ width: 190 }}><span className="sr-only">Ação</span></th></tr></thead>
          <tbody>
            {alunos.map(a => (
              <tr key={a.id}>
                <td><Link className="link-sublinhado" to={`/alunos/${a.id}`} state={{ de: `/turmas/${t.id}?aba=alunos` }}>{a.nome}</Link></td>
                <td className="saude-linha">{a.alergia || a.condicao ? <span className="alerta-saude"><Icone nome="saude" tam={16} />{[a.alergia, a.condicao].filter(Boolean).join(' · ')}</span> : <span className="sem-saude">Nenhuma informada</span>}</td>
                <td className="freq"><SeloFreq f={frequenciaAluno(t, a.id)} /></td>
                <td><Botao tipo="secundario" onClick={() => tirar(a)} rotulo={`Tirar da turma: ${a.nome}`}>Tirar da turma</Botao></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AbaFrequencia({ t, alunos, abrirDia, lista }: { t: Turma; alunos: Aluno[]; abrirDia: (d: string) => void; lista: () => void }) {
  const [modo, setModo] = useState<'aluno' | 'aula'>('aluno');
  const datas = useMemo(() => Object.keys(t.chamadas).sort((a, b) => ordemData(a) - ordemData(b)).slice(-7), [t.chamadas]);
  const seg = (
    <>
      <div className="segmentado" role="group" aria-label="Ver frequência">
        <button type="button" aria-pressed={modo === 'aluno'} onClick={() => setModo('aluno')}>Por aluno</button>
        <button type="button" aria-pressed={modo === 'aula'} onClick={() => setModo('aula')}>Por aula</button>
      </div>
      <Botao tipo="secundario" icone="documento" onClick={lista}>Gerar lista de presença</Botao>
    </>
  );
  if (modo === 'aula') {
    return (
      <div className="aba-freq">
        <div className="freq-topo">{seg}<span className="freq-dica">Clique numa aula para abrir a chamada daquele dia.</span></div>
        <div className="lista-rola">
          <table className="tabela-leve por-aula">
            <thead><tr><th>Aula</th><th>Presentes</th><th>Faltas</th><th>Justificadas</th><th>Sem marcar</th></tr></thead>
            <tbody>
              {[...datas].reverse().map(x => {
                const c = contar(t, x, alunos);
                return (
                  <tr key={x}>
                    <td><button type="button" className="link-sublinhado" onClick={() => abrirDia(x)}>{nomeDia(x)}, {x}</button>{x === hoje() && <span className="selo-hoje">Hoje</span>}</td>
                    <td className={c.p ? 'n-p' : ''}>{c.p}</td><td className={c.f ? 'n-f' : ''}>{c.f}</td><td className={c.j ? 'n-j' : ''}>{c.j}</td><td>{c.sem}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  return (
    <div className="aba-freq">
      <div className="freq-topo">
        {seg}
        <span className="freq-dica">Últimas {datas.length} aulas · o % considera todo o período e não conta faltas justificadas</span>
        <span className="legenda"><i className="marca-freq p"><Icone nome="feito" tam={14} largura={2.6} /></i>Presente<i className="marca-freq f">×</i>Falta<i className="marca-freq j">J</i>Justificada</span>
      </div>
      <div className="lista-rola">
        <table className="tabela-leve por-aluno">
          <thead>
            <tr>
              <th>Aluno</th>
              {datas.map(x => <th key={x} className="col-data"><button type="button" onClick={() => abrirDia(x)} aria-label={`Abrir chamada de ${x}`}><small>{siglaDia(x)}</small><b>{x.slice(0, 5)}</b></button></th>)}
              <th className="col-pc">% no período</th>
            </tr>
          </thead>
          <tbody>
            {alunos.map(a => {
              const f = frequenciaAluno(t, a.id);
              return (
                <tr key={a.id}>
                  <td><strong>{a.nome}</strong></td>
                  {datas.map(x => {
                    const m = t.chamadas[x]?.[a.id]?.m;
                    return <td key={x} className="col-data">{m === 'P' ? <i className="marca-freq p" title="Presente"><Icone nome="feito" tam={14} largura={2.6} /><span className="sr-only">Presente</span></i> : m === 'F' ? <i className="marca-freq f" title="Falta">×<span className="sr-only">Falta</span></i> : m === 'J' ? <i className="marca-freq j" title="Justificada">J<span className="sr-only">ustificada</span></i> : <span className="traco">–</span>}</td>;
                  })}
                  <td className={`col-pc ${f !== null && f < 70 ? 'baixa' : f !== null && f < 80 ? 'atencao' : ''}`}>{f === null ? '–' : `${f}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AbaDados({ t, alunos, desativar, remover, reativar }: { t: Turma; alunos: Aluno[]; desativar: () => void; remover: () => void; reativar: () => void }) {
  const Dado = ({ r, children }: { r: string; children: ReactNode }) => <div className="dado forte"><dt>{r}</dt><dd>{children}</dd></div>;
  return (
    <div className="aba-dados">
      <dl className="dados-grade">
        <Dado r="Nome da turma">{t.nome}</Dado>
        <Dado r="Modalidade"><EtiquetaModalidade m={t.modalidade} /></Dado>
        <Dado r="Situação"><EtiquetaStatus status={t.ativa ? 'Ativa' : 'Inativa'} /></Dado>
        <Dado r="Professor(a)">{semTitulo(t.professor)}</Dado>
        <Dado r="Sala ou local">{t.sala || 'Não informado'}</Dado>
        <Dado r="Ocupação">{alunos.length} {alunos.length === 1 ? 'aluno' : 'alunos'} em {t.vagas} vagas ({t.vagas - alunos.length} {t.vagas - alunos.length === 1 ? 'livre' : 'livres'})</Dado>
        <Dado r="Dias e horários">{t.horarios.map(h => <span className="bloco-linha" key={h.dia}>{h.dia} · {h.inicio} às {h.fim}</span>)}</Dado>
        <Dado r="Início das aulas">{t.inicio}</Dado>
        <Dado r="Encerramento">{t.encerramento || 'Sem data de término'}</Dado>
        {t.observacoes && <Dado r="Observações">{t.observacoes}</Dado>}
      </dl>
      <div className="zona-perigo">
        <div><strong>{t.ativa ? 'Desativar ou remover a turma' : 'Remover a turma'}</strong><p>{t.ativa ? 'Desativar guarda o histórico e dá para reativar depois. Remover apaga a turma para sempre.' : 'A turma já está desativada. Remover apaga a turma para sempre.'}</p></div>
        {t.ativa ? (
          <span className="botao-com-dica">
            <Botao tipo="secundario" icone="arquivar" onClick={desativar}>Desativar turma</Botao>
            <DicaAjuda posicao="cima" rotulo="O que faz Desativar turma" titulo="Desativar turma" texto="Encerra ou pausa a turma mantendo as chamadas e o histórico guardados. É possível reativar depois." />
          </span>
        ) : <Botao tipo="secundario" icone="arquivar" onClick={reativar}>Reativar turma</Botao>}
        <span className="botao-com-dica">
          <Botao tipo="perigo" icone="lixeira" onClick={remover}>Remover turma</Botao>
          <DicaAjuda posicao="cima" rotulo="O que faz Remover turma" titulo="Remover turma" texto="Apaga a turma e as chamadas para sempre. Use para turmas criadas por engano." />
        </span>
      </div>
    </div>
  );
}

function JanelaAdicionar({ t, alunos, fechar, adicionou }: { t: Turma; alunos: Aluno[]; fechar: () => void; adicionou: () => void }) {
  const { s, d, aviso } = useStore();
  const [busca, setBusca] = useState('');
  const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const livres = t.vagas - alunos.length;
  const [sel, setSel] = useState<string[]>([]);
  const [confirmar, setConfirmar] = useState(false);
  const lista = s.alunos.filter(a => !a.turmaIds.includes(t.id) && a.status !== 'Inativo' && !a.rascunho && norm(a.nome).includes(norm(busca))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const escolhidos = s.alunos.filter(a => sel.includes(a.id));
  const cheia = sel.length >= livres;
  const qtd = sel.length === 1 ? '1 aluno' : `${sel.length} alunos`;
  const add = () => {
    for (const a of escolhidos) d({ t: 'adicionarNaTurma', alunoId: a.id, turmaId: t.id });
    aviso(escolhidos.length === 1 ? `${escolhidos[0].nome} entrou na turma` : `${escolhidos.length} alunos entraram na turma`);
    adicionou();
  };
  if (confirmar) {
    return (
      <JanelaConfirmacao key="confirmar" titulo={`Adicionar ${qtd} à ${t.nome}?`} texto={`Depois disso, ${livres - sel.length === 1 ? 'resta 1 vaga' : `restam ${livres - sel.length} vagas`}.`} icone="adicionar" fechar={fechar} largura={640}>
        <ul className="lista-compacta">{escolhidos.map(a => <li key={a.id}>{a.nome}</li>)}</ul>
        <CaixaAviso icone="info" titulo="Dias e horários da turma" texto={`${horariosTexto(t)} · ${comTitulo(t.professor)}. Avise a família.`} />
        <BotoesJanela>
          <Botao tipo="secundario" largo onClick={() => setConfirmar(false)}>Voltar</Botao>
          <Botao largo icone="adicionar" onClick={add}>{sel.length === 1 ? 'Adicionar aluno' : 'Adicionar alunos'}</Botao>
        </BotoesJanela>
      </JanelaConfirmacao>
    );
  }
  return (
    <JanelaConfirmacao key="escolher" titulo={`Adicionar alunos à ${t.nome}`} texto={livres > 0 ? `${livres === 1 ? 'Resta 1 vaga' : `Restam ${livres} vagas`}. Marque os alunos que vão entrar na turma.` : 'Turma sem vagas'} fechar={fechar} largura={720}>
      <CampoBusca valor={busca} onChange={setBusca} placeholder="Buscar aluno pelo nome" />
      <ul className="lista-adicionar">
        {lista.map(a => {
          const tp = turmaPrincipal(a, s.turmas);
          const marcado = sel.includes(a.id);
          return (
            <li key={a.id} className={marcado ? 'sel' : ''}>
              <CaixaSelecao rotulo={a.nome} marcada={marcado} onChange={v => setSel(v ? (cheia ? sel : [...sel, a.id]) : sel.filter(x => x !== a.id))}>
                <span className="aluno-add"><strong>{a.nome}</strong><small>{idadeTexto(a.nascimento)}{tp ? ` · ${tp.modalidade === 'oficinas' ? tp.nome : `${NOME_MODALIDADE[tp.modalidade]} ${tp.curto}`}` : ''}</small></span>
              </CaixaSelecao>
            </li>
          );
        })}
      </ul>
      {cheia && livres > 0 && <p className="campo-ajuda">Você já marcou o número de vagas livres.</p>}
      <BotoesJanela>
        <Botao tipo="secundario" largo onClick={fechar}>Cancelar</Botao>
        <Botao largo icone="adicionar" disabled={sel.length === 0} onClick={() => setConfirmar(true)}>{sel.length ? `Adicionar ${qtd}` : 'Adicionar alunos'}</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}

export default function PaginaTurma() {
  const { id } = useParams();
  const { s, d, aviso } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const t = s.turmas.find(x => x.id === id);
  const aba = params.get('aba') ?? 'chamada';
  const [dataEsc, setDataEsc] = useState(params.get('data') ?? hoje());
  const [tirar, setTirar] = useState<Aluno | null>(null);
  const [janela, setJanela] = useState<'adicionar' | 'desativar' | 'remover' | 'frequencia' | 'saude' | null>(null);
  const gerar = useGerar();
  // Snapshot único criado em memória no momento em que o usuário abre a página da turma (#/turmas/:id, independente da aba).
  // Ao sair da página, trocar de turma ou fechar o navegador, o componente desmonta e o snapshot é descartado;
  // as edições feitas já ficaram salvas no store/localStorage.
  const snapshotRef = useRef<{ turmaId: string; chamadas: Record<string, DiaChamada> } | null>(null);
  if (t && snapshotRef.current?.turmaId !== t.id) {
    snapshotRef.current = { turmaId: t.id, chamadas: clonarChamadas(t.chamadas) };
  }
  if (!t) return <Pagina><BarraCaminho voltar="/turmas" /></Pagina>;
  const alunos = alunosDaTurma(t, s.alunos);
  const lista = `/turmas/lista/${t.modalidade}`;
  const abrirDia = (x: string) => { setDataEsc(x); setParams({ aba: 'chamada' }); };
  return (
    <Pagina fixa className="pagina-turma">
      <BarraCaminho voltar={lista} caminho={[{ nome: 'Turmas', para: '/turmas' }, { nome: FILTROS[t.modalidade].caminho, para: lista }, { nome: t.nome }]} />
      <section className="turma-topo">
        <h1>{t.nome}</h1>
        <EtiquetaStatus status={t.ativa ? 'Ativa' : 'Inativa'} />
        <EtiquetaModalidade m={t.modalidade} />
        <span className="turma-info"><span>{comTitulo(t.professor)}</span><strong>{alunos.length} {alunos.length === 1 ? 'aluno' : 'alunos'} · {t.vagas - alunos.length} {t.vagas - alunos.length === 1 ? 'vaga livre' : 'vagas livres'} de {t.vagas}</strong></span>
        <span className="espaco" />
        <Botao tipo="secundario" icone="editar" para={`/turmas/${t.id}/editar`}>Editar turma</Botao>
        <Botao icone="adicionar" onClick={() => setJanela('adicionar')}>Adicionar aluno</Botao>
      </section>
      <section className="turma-abas">
        <Abas prefixoId="turma" rotulo="Partes da turma" atual={aba} abas={ABAS} onChange={v => setParams({ aba: v }, { replace: true })} />
        <div id="turma-painel" className="aba-conteudo" role="tabpanel" aria-labelledby={`turma-aba-${aba}`}>
          {aba === 'chamada' && <AbaChamada t={t} alunos={alunos} data={dataEsc} setData={setDataEsc} inicial={snapshotRef.current?.chamadas[dataEsc]} />}
          {aba === 'alunos' && <AbaAlunos t={t} alunos={alunos} tirar={setTirar} saude={() => setJanela('saude')} />}
          {aba === 'frequencia' && <AbaFrequencia t={t} alunos={alunos} abrirDia={abrirDia} lista={() => setJanela('frequencia')} />}
          {aba === 'dados' && <AbaDados t={t} alunos={alunos} desativar={() => setJanela('desativar')} remover={() => setJanela('remover')} reativar={() => { d({ t: 'reativarTurma', id: t.id }); aviso(`${t.nome} reativada`); }} />}
        </div>
      </section>
      {tirar && (
        <JanelaConfirmacao titulo={`Tirar ${tirar.nome} da turma?`} texto={`${tirar.sexo === 'Feminino' ? 'Ela' : 'Ele'} continua cadastrad${tirar.sexo === 'Feminino' ? 'a' : 'o'} e a vaga fica livre para outro aluno. As presenças e faltas ${tirar.sexo === 'Feminino' ? 'dela' : 'dele'} nesta turma continuam guardadas.`} icone="alunos" perigo fechar={() => setTirar(null)} largura={720}>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setTirar(null)}>Voltar</Botao>
            <Botao tipo="perigo-cheio" largo onClick={() => { d({ t: 'tirarDaTurma', alunoId: tirar.id, turmaId: t.id }); aviso(`${tirar.nome} saiu da turma`); setTirar(null); }}>Tirar da turma</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
      {(janela === 'frequencia' || janela === 'saude') && <JanelaGerar tipo={janela} turmaInicial={t.id} de={`/turmas/${t.id}?aba=${aba}`} fechar={() => setJanela(null)} gerar={p => { gerar(p); nav('/relatorios/pronto'); }} />}
      {janela === 'adicionar' && <JanelaAdicionar t={t} alunos={alunos} fechar={() => setJanela(null)} adicionou={() => { setJanela(null); setParams({ aba: 'alunos' }, { replace: true }); }} />}
      {janela === 'desativar' && <JanelaDesativarTurmas turmas={[t]} fechar={() => setJanela(null)} confirmar={(data, motivo) => { d({ t: 'desativarTurmas', ids: [t.id], data, motivo }); aviso(`${t.nome} desativada`); nav(lista); }} />}
      {janela === 'remover' && <JanelaRemoverTurma turma={t} fechar={() => setJanela(null)} desativar={(data, motivo) => { d({ t: 'desativarTurmas', ids: [t.id], data, motivo }); aviso(`${t.nome} desativada`); nav(lista); }} apagar={() => { d({ t: 'removerTurma', id: t.id }); aviso(`${t.nome} removida`); nav(lista); }} />}
    </Pagina>
  );
}
