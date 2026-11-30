import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { BarraCaminho, Pagina } from '../../components/Layout';
import { Botao } from '../../components/Botao';
import { CaixaSelecao } from '../../components/Campo';
import { CampoBusca, Filtro, cliqueLinha } from '../../components/Lista';
import { EtiquetaModalidade, EtiquetaStatus, InfoPendencias, DicaAjuda } from '../../components/Etiqueta';
import { Icone } from '../../components/Icone';
import { JanelaDesativar, JanelaRemover, pendenciasAluno, turmaPrincipal, turmasDoAluno } from './comum';
import { hoje } from '../../utils/datas';
import { CURTO_MODALIDADE } from '../../data/tipos';
import type { Aluno } from '../../data/tipos';

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

export default function ListaAlunos() {
  const { s, d, aviso } = useStore();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [busca, setBusca] = useState('');
  const [modalidade, setModalidade] = useState('Todas');
  const [turma, setTurma] = useState('Todas');
  const [status, setStatus] = useState('Todos');
  const [desc, setDesc] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [janela, setJanela] = useState<'desativar' | 'remover' | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const procurar = params.get('procurar');
  useEffect(() => { if (procurar) ref.current?.focus(); }, [procurar]);

  const turmasDe = (a: Aluno) => turmasDoAluno(a, s.turmas);
  const nomesTurma = useMemo(() => {
    const set = new Set<string>();
    for (const a of s.alunos) {
      const ts = turmasDoAluno(a, s.turmas);
      if (!ts.length) set.add('Sem turma');
      else for (const t of ts) set.add(t.curto);
    }
    return ['Todas', ...[...set].sort((a, b) => a.localeCompare(b, 'pt-BR'))];
  }, [s.alunos, s.turmas]);
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const lista = useMemo(() => {
    const l = s.alunos.filter(a => {
      const ts = turmasDe(a);
      const okNome = norm(a.nome).includes(norm(busca.trim()));
      const okMod = modalidade === 'Todas' || CURTO_MODALIDADE[a.modalidade] === modalidade || ts.some(t => CURTO_MODALIDADE[t.modalidade] === modalidade);
      const okTurma = turma === 'Todas' || (turma === 'Sem turma' ? ts.length === 0 : ts.some(t => t.curto === turma));
      const okStatus = status === 'Todos' || a.status === status;
      return okNome && okMod && okTurma && okStatus;
    });
    l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') * (desc ? -1 : 1));
    return l;
  }, [s.alunos, s.turmas, busca, modalidade, turma, status, desc]);
  const exibicaoLinha = (a: Aluno) => {
    const ts = turmasDe(a);
    const escolhida = (turma !== 'Todas' ? ts.find(t => t.curto === turma) : undefined)
      ?? (modalidade !== 'Todas' ? ts.find(t => CURTO_MODALIDADE[t.modalidade] === modalidade) : undefined)
      ?? turmaPrincipal(a, s.turmas);
    const modExibida = escolhida?.modalidade ?? a.modalidade;
    const extras = ts.length > 1 ? ts.length - 1 : 0;
    return { modExibida, turmaTexto: escolhida?.curto ?? 'Sem turma', extras, todasTexto: ts.map(t => t.nome).join(', ') };
  };

  const ativos = s.alunos.filter(a => a.status === 'Ativo').length;
  const q = busca.trim();
  const titulo = q ? `${plural(lista.length, 'aluno encontrado', 'alunos encontrados')} para “${q}”` : `${plural(s.alunos.length, 'aluno cadastrado', 'alunos cadastrados')} · ${plural(ativos, 'ativo', 'ativos')}`;
  const visiveisSel = lista.filter(a => sel.includes(a.id));
  const todos = lista.length > 0 && visiveisSel.length === lista.length;
  const parcial = visiveisSel.length > 0 && !todos;
  const alvo = s.alunos.filter(a => sel.includes(a.id));
  const limpar = () => { setBusca(''); setModalidade('Todas'); setTurma('Todas'); setStatus('Todos'); };

  const desativar = (data: string, motivo: string) => {
    d({ t: 'desativarAlunos', ids: sel, data, motivo });
    aviso(`${plural(sel.length, 'aluno desativado', 'alunos desativados')}`);
    setJanela(null); setSel([]);
  };
  const remover = () => {
    d({ t: 'removerAlunos', ids: sel });
    aviso(`${plural(sel.length, 'aluno removido', 'alunos removidos')}`);
    setJanela(null); setSel([]);
  };
  const destino = (a: Aluno) => (a.rascunho ? `/alunos/matricula/${a.modalidade}?rascunho=${a.id}` : `/alunos/${a.id}`);

  return (
    <Pagina fixa className="lista-alunos">
      <BarraCaminho voltar="/" />
      <div className="linha-titulo">
        <div>
          <h1 className="titulo-36">Alunos</h1>
          <p className="subtitulo-16" aria-live="polite">{titulo}</p>
        </div>
        <Botao icone="adicionar" para="/alunos/matricula">Adicionar aluno</Botao>
      </div>
      <div className="busca-filtros">
        <CampoBusca inputRef={ref} valor={busca} onChange={setBusca} placeholder="Buscar aluno pelo nome" />
        <Filtro rotulo="Modalidade" valor={modalidade} padrao="Todas" opcoes={['Todas', 'Ed. Infantil', 'Contraturno', 'Oficinas']} onChange={setModalidade} />
        <Filtro rotulo="Turma" valor={turma} padrao="Todas" opcoes={nomesTurma} onChange={setTurma} />
        <Filtro rotulo="Status" valor={status} padrao="Todos" opcoes={['Todos', 'Ativo', 'Pendente', 'Inativo']} onChange={setStatus} />
        <Botao tipo="discreto" onClick={limpar}>Limpar filtros</Botao>
      </div>
      {sel.length > 0 && (
        <div className="faixa-selecao" role="region" aria-label="Ações dos selecionados">
          <strong>{plural(sel.length, 'aluno selecionado', 'alunos selecionados')}</strong>
          <span className="espaco" />
          <span className="botao-com-dica">
            <Botao tipo="secundario" icone="arquivar" onClick={() => setJanela('desativar')}>Desativar</Botao>
            <DicaAjuda rotulo="O que faz Desativar" titulo="Desativar" texto="Registra a saída do aluno da ONG mantendo a ficha e o histórico guardados. É possível reativar depois." />
          </span>
          <span className="botao-com-dica">
            <Botao tipo="perigo" icone="lixeira" onClick={() => setJanela('remover')}>Remover</Botao>
            <DicaAjuda rotulo="O que faz Remover" titulo="Remover" texto="Apaga a ficha e o histórico do aluno para sempre. Use para cadastros feitos por engano." />
          </span>
          <Botao tipo="discreto" onClick={() => setSel([])}>Cancelar seleção</Botao>
        </div>
      )}
      <div className="tabela-cartao">
        <div className="tabela-rola" tabIndex={0} role="region" aria-label="Lista de alunos">
          <table className="tabela tabela-alunos">
            <thead>
              <tr>
                <th className="col-sel"><CaixaSelecao oculto rotulo="Selecionar todos" marcada={todos} parcial={parcial} onChange={v => setSel(v ? [...new Set([...sel, ...lista.map(a => a.id)])] : sel.filter(i => !lista.some(a => a.id === i)))} /></th>
                <th aria-sort={desc ? 'descending' : 'ascending'}><button type="button" className="ordenar" onClick={() => setDesc(!desc)}>Nome <Icone nome="ordenar" tam={15} /></button></th>
                <th style={{ width: 220 }}>Modalidade</th>
                <th style={{ width: 180 }}>Turma</th>
                <th style={{ width: 150 }}>Status</th>
                <th style={{ width: 52 }}><span className="sr-only">Ver ficha</span></th>
              </tr>
            </thead>
            <tbody>
              {lista.map(a => {
                const ex = exibicaoLinha(a);
                return (
                <tr key={a.id} className={`linha-clicavel ${sel.includes(a.id) ? 'sel' : ''}`} {...cliqueLinha(() => nav(destino(a)))}>
                  <td className="col-sel"><CaixaSelecao oculto rotulo={`Selecionar ${a.nome}`} marcada={sel.includes(a.id)} onChange={v => setSel(v ? [...sel, a.id] : sel.filter(i => i !== a.id))} /></td>
                  <td><Link className="link-nome" to={destino(a)}>{a.nome}</Link></td>
                  <td><EtiquetaModalidade m={ex.modExibida} /></td>
                  <td title={ex.extras ? ex.todasTexto : undefined}>{ex.turmaTexto}{ex.extras > 0 && <span className="mais-turmas">+{ex.extras}</span>}</td>
                  <td><span className="status-com-info"><EtiquetaStatus status={a.status} />{a.status === 'Pendente' && <InfoPendencias nome={a.nome} itens={pendenciasAluno(a)} />}</span></td>
                  <td><Link className="seta-linha" to={destino(a)} aria-label={`Ver ficha de ${a.nome}`} title="Mais informações"><Icone nome="ver" tam={20} /></Link></td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="tabela-rodape">
          Mostrando {lista.length} de {plural(s.alunos.length, 'aluno', 'alunos')}
          {busca && <> · <button type="button" className="link-texto" onClick={() => setBusca('')}>Limpar busca</button></>}
        </div>
      </div>
      {janela === 'desativar' && <JanelaDesativar alunos={alvo} turmas={s.turmas} fechar={() => setJanela(null)} confirmar={desativar} />}
      {janela === 'remover' && <JanelaRemover alunos={alvo} turmas={s.turmas} fechar={() => setJanela(null)} confirmar={remover} desativar={() => desativar(hoje(), 'Não informado')} />}
    </Pagina>
  );
}
