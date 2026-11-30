import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { novoId, useStore } from '../../store/store';
import { BarraCaminho, Pagina } from '../../components/Layout';
import { Botao } from '../../components/Botao';
import { Campo, GrupoOpcoes } from '../../components/Campo';
import { BotoesJanela, JanelaConfirmacao } from '../../components/Janela';
import { completarHora, dataValida, mascaraData, mascaraHora, ordemData } from '../../utils/datas';
import { FILTROS } from './comum';
import type { HorarioDia, Modalidade, Turma } from '../../data/tipos';

const DIAS = [['Seg', 'Segunda'], ['Ter', 'Terça'], ['Qua', 'Quarta'], ['Qui', 'Quinta'], ['Sex', 'Sexta'], ['Sáb', 'Sábado']];
const MODS = [{ v: 'infantil', t: 'Educação Infantil' }, { v: 'contraturno', t: 'Contraturno' }, { v: 'oficinas', t: 'Oficinas' }];
const PREFIXO_MOD: Record<Modalidade, string> = { infantil: 'Turma ', contraturno: 'Contraturno – ', oficinas: 'Oficina de ' };
const EXEMPLO_MOD: Record<Modalidade, string> = { infantil: 'Ex.: Turma 2C', contraturno: 'Ex.: Contraturno – Manhã C', oficinas: 'Ex.: Oficina de Judô' };
const REGEX_PREFIXOS = /^(?:turma\s*|contraturno\s*[–-]\s*|oficina\s+de\s*)/i;
const norm = (t: string) => t.trim().toLowerCase();
const curtoDe = (nome: string, m: string) => (m === 'oficinas' ? nome.replace(/^Oficina de /i, '') : m === 'contraturno' ? nome.replace(/^Contraturno\s*[–-]\s*/i, '') : nome);
const horaValida = (h: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

interface FormT { modalidade: string; nome: string; professor: string; sala: string; observacoes: string; horarios: HorarioDia[]; inicio: string; encerramento: string; vagas: number }

export default function FormTurma() {
  const { id } = useParams();
  const { s, d, aviso } = useStore();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const edit = s.turmas.find(t => t.id === id);
  const de = params.get('de') ?? (edit ? edit.modalidade : 'todos');
  const modInicial = FILTROS[de]?.mod ?? '';
  const vazio: FormT = { modalidade: modInicial, nome: modInicial ? PREFIXO_MOD[modInicial] : '', professor: '', sala: '', observacoes: '', horarios: [], inicio: '', encerramento: '', vagas: 0 };
  const orig = useMemo<FormT>(() => (edit ? { modalidade: edit.modalidade, nome: edit.nome, professor: edit.professor, sala: edit.sala, observacoes: edit.observacoes, horarios: edit.horarios, inicio: edit.inicio, encerramento: edit.encerramento, vagas: edit.vagas } : vazio), [id]);
  const [f, setF] = useState<FormT>(orig);
  const [tocado, setTocado] = useState<{ inicio?: boolean; encerramento?: boolean }>({});
  const [sair, setSair] = useState(false);
  const [confirmarSalvar, setConfirmarSalvar] = useState(false);
  const matriculados = edit ? s.alunos.filter(a => a.turmaIds.includes(edit.id)).length : 0;
  const vagasPoucas = !!edit && f.vagas < matriculados;
  const set = <K extends keyof FormT>(k: K, v: FormT[K]) => setF(x => ({ ...x, [k]: v }));
  const mudarModalidade = (novaMod: string) => {
    const novoPrefixo = PREFIXO_MOD[novaMod as Modalidade] ?? '';
    setF(x => {
      const resto = x.nome.replace(REGEX_PREFIXOS, '');
      return { ...x, modalidade: novaMod, nome: `${novoPrefixo}${resto}` };
    });
  };
  const mudou = JSON.stringify(f) !== JSON.stringify(orig);
  const voltarPara = edit ? `/turmas/${edit.id}` : `/turmas/lista/${de}`;
  const tentarSair = () => (mudou ? setSair(true) : nav(voltarPara));
  const nomeDuplicado = s.turmas.some(t => t.id !== edit?.id && norm(t.nome) === norm(f.nome) && !!f.nome.trim());
  const errosHora = f.horarios.filter(h => horaValida(h.inicio) && horaValida(h.fim) && h.fim <= h.inicio).map(h => h.dia);
  // Think Aloud (item 44): valida datas incompletas/inválidas inline (ex.: ano com 2 dígitos "26" em vez de "2026").
  const erroDataTexto = (v: string) => (v.length === 10 ? 'Data inválida. Confira o dia e o mês.' : 'Escreva a data completa no formato dd/mm/aaaa (ano com 4 dígitos).');
  const inicioInvalido = !!f.inicio && !dataValida(f.inicio);
  const encerramentoInvalido = !!f.encerramento && !dataValida(f.encerramento);
  const erroInicio = inicioInvalido && (tocado.inicio || f.inicio.length === 10) ? erroDataTexto(f.inicio) : undefined;
  const erroEncFormato = encerramentoInvalido && (tocado.encerramento || f.encerramento.length === 10) ? erroDataTexto(f.encerramento) : undefined;
  const erroFim = !encerramentoInvalido && f.encerramento && dataValida(f.encerramento) && dataValida(f.inicio) && ordemData(f.encerramento) < ordemData(f.inicio);
  const temErro = nomeDuplicado || errosHora.length > 0 || !!erroInicio || !!erroEncFormato || !!erroFim || vagasPoucas;
  const ROTULOS: Record<keyof FormT, string> = { modalidade: 'Modalidade', nome: 'Nome da turma', professor: 'Professor(a)', sala: 'Sala ou local', observacoes: 'Observações', horarios: 'Dias e horários', inicio: 'Início das aulas', encerramento: 'Encerramento', vagas: 'Número de vagas' };
  const mudancas = (Object.keys(ROTULOS) as (keyof FormT)[]).filter(k => JSON.stringify(f[k]) !== JSON.stringify(orig[k]));
  const prefixoAtual = PREFIXO_MOD[f.modalidade as Modalidade] ?? '';
  const nomePreenchido = !!f.nome.trim() && norm(f.nome) !== norm(prefixoAtual);
  const completo = !!f.modalidade && nomePreenchido && !!f.professor.trim() && f.horarios.length > 0 && f.horarios.every(h => horaValida(h.inicio) && horaValida(h.fim)) && dataValida(f.inicio) && (!f.encerramento || dataValida(f.encerramento)) && f.vagas > 0;
  const pronto = completo && !temErro;
  const toggleDia = (dia: string) => set('horarios', f.horarios.some(h => h.dia === dia) ? f.horarios.filter(h => h.dia !== dia) : DIAS.map(x => x[1]).flatMap(n => { const ex = f.horarios.find(h => h.dia === n); return n === dia ? [{ dia, inicio: f.horarios[0]?.inicio ?? '', fim: f.horarios[0]?.fim ?? '' }] : ex ? [ex] : []; }));
  const setHora = (dia: string, k: 'inicio' | 'fim', v: string) => set('horarios', f.horarios.map(h => (h.dia === dia ? { ...h, [k]: mascaraHora(v) } : h)));

  const salvar = () => {
    if (edit) {
      d({ t: 'salvarTurma', turma: { ...edit, ...f, modalidade: f.modalidade as Modalidade, curto: curtoDe(f.nome, f.modalidade) } });
      aviso('Alterações salvas');
      nav(`/turmas/${edit.id}?aba=dados`);
    } else {
      const nova: Turma = { ...f, id: novoId(f.nome, s.turmas), modalidade: f.modalidade as Modalidade, curto: curtoDe(f.nome, f.modalidade), ativa: true, chamadas: {} };
      d({ t: 'salvarTurma', turma: nova });
      aviso('Turma cadastrada');
      nav(`/turmas/lista/${f.modalidade}`);
    }
  };
  const status = temErro
    ? `Corrija os campos em vermelho para ${edit ? 'salvar' : 'cadastrar'}.`
    : (inicioInvalido || encerramentoInvalido)
      ? 'Confira as datas: use o formato dd/mm/aaaa (ano com 4 dígitos).'
      : edit ? (mudou ? 'Alterações ainda não salvas.' : 'Nenhuma alteração ainda.') : completo ? 'Tudo certo para cadastrar.' : 'Faltam campos com * para cadastrar.';
  const caminho = edit
    ? [{ nome: 'Turmas', para: '/turmas' }, { nome: FILTROS[edit.modalidade].caminho, para: `/turmas/lista/${edit.modalidade}` }, { nome: edit.nome, para: `/turmas/${edit.id}` }, { nome: 'Editar turma' }]
    : [{ nome: 'Turmas', para: '/turmas' }, { nome: 'Nova turma' }];
  return (
    <Pagina fixa className="form-turma">
      <BarraCaminho onVoltar={tentarSair} caminho={caminho} />
      <div className="titulo-bloco">
        <h1 className="titulo-40 preto">{edit ? 'Editar turma' : 'Nova turma'}</h1>
        <p className="subtitulo-18 preto">{edit ? `${edit.nome} · ` : ''}Campos com * são obrigatórios.</p>
      </div>
      <form className="cartao-form-turma" noValidate onSubmit={e => { e.preventDefault(); if (edit) { if (pronto && mudou) setConfirmarSalvar(true); } else if (pronto) salvar(); }}>
        <div className="form-turma-grade">
          <section>
            <h2>Sobre a turma</h2>
            <GrupoOpcoes rotulo="Modalidade" obrigatorio valor={f.modalidade} onChange={mudarModalidade} opcoes={MODS} />
            <Campo rotulo="Nome da turma" obrigatorio placeholder={EXEMPLO_MOD[f.modalidade as Modalidade] ?? 'Ex.: Oficina de Judô'} valor={f.nome} onChange={v => set('nome', v)} erro={nomeDuplicado ? 'Já existe uma turma com esse nome. Escolha outro nome.' : undefined} />
            <div className="grade-2 estreita">
              <Campo rotulo="Nome do(a) professor(a)" obrigatorio placeholder="Nome completo" valor={f.professor} onChange={v => set('professor', v)} />
              <Campo rotulo="Sala ou local" placeholder="Ex.: Sala 2" valor={f.sala} onChange={v => set('sala', v)} />
            </div>
            <Campo multilinha rotulo="Observações" placeholder="Opcional. Ex.: material que precisa levar" valor={f.observacoes} onChange={v => set('observacoes', v)} />
          </section>
          <section>
            <h2>Quando acontece</h2>
            <fieldset className="dias-semana">
              <legend>Dias da semana *</legend>
              <div>
                {DIAS.map(([sigla, dia]) => (
                  <button key={dia} type="button" aria-label={dia} aria-pressed={f.horarios.some(h => h.dia === dia)} className={f.horarios.some(h => h.dia === dia) ? 'sel' : ''} onClick={() => toggleDia(dia)}>{sigla}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="horarios">
              <legend>Horário de cada dia *</legend>
              {f.horarios.length === 0 ? <p className="campo-ajuda">Marque os dias acima para informar o horário de cada um.</p> : <p className="campo-ajuda">Formato de 24 horas, por exemplo 14:00 ou 15:30. Se escrever só “14”, completa para 14:00.</p>}
              {f.horarios.map(h => {
                const erro = errosHora.includes(h.dia);
                return (
                  <div key={h.dia}>
                    <div className="linha-horario">
                      <strong>{h.dia}</strong>
                      <input className="caixa" aria-label={`${h.dia}, início`} placeholder="00:00" value={h.inicio} onChange={e => setHora(h.dia, 'inicio', e.target.value)} onBlur={e => set('horarios', f.horarios.map(x => (x.dia === h.dia ? { ...x, inicio: completarHora(e.target.value) } : x)))} />
                      <span>às</span>
                      <input className={`caixa ${erro ? 'erro' : ''}`} aria-invalid={erro || undefined} aria-label={`${h.dia}, fim`} placeholder="00:00" value={h.fim} onChange={e => setHora(h.dia, 'fim', e.target.value)} onBlur={e => set('horarios', f.horarios.map(x => (x.dia === h.dia ? { ...x, fim: completarHora(e.target.value) } : x)))} />
                    </div>
                    {erro && <p className="campo-erro">{h.dia}: o fim precisa ser depois do início.</p>}
                  </div>
                );
              })}
            </fieldset>
            <div className="grade-2 estreita">
              <Campo rotulo="Início das aulas" obrigatorio placeholder="dd/mm/aaaa" mascara={mascaraData} valor={f.inicio} onChange={v => set('inicio', v)} onBlur={() => setTocado(x => ({ ...x, inicio: true }))} erro={erroInicio} />
              <Campo rotulo="Encerramento" placeholder="Sem data de término" mascara={mascaraData} valor={f.encerramento} onChange={v => set('encerramento', v)} onBlur={() => setTocado(x => ({ ...x, encerramento: true }))} erro={erroEncFormato ?? (erroFim ? 'O encerramento precisa ser depois do início.' : undefined)} />
            </div>
            <div className="campo vagas">
              <span id="rot-vagas" className="campo-rotulo"><b>Número de vagas *</b></span>
              <div>
                <button type="button" aria-label="Diminuir vagas" disabled={f.vagas <= Math.max(0, matriculados)} onClick={() => set('vagas', Math.max(matriculados, f.vagas - 1))}>−</button>
                <input className={`caixa ${vagasPoucas ? 'erro' : ''}`} aria-labelledby="rot-vagas" aria-invalid={vagasPoucas || undefined} aria-describedby={edit ? 'vagas-m' : undefined} inputMode="numeric" value={f.vagas} onChange={e => set('vagas', Number(e.target.value.replace(/\D/g, '')) || 0)} />
                <button type="button" aria-label="Aumentar vagas" onClick={() => set('vagas', f.vagas + 1)}>+</button>
              </div>
              {vagasPoucas
                ? <p className="campo-erro" id="vagas-m">A turma tem {matriculados} {matriculados === 1 ? 'aluno' : 'alunos'}. O número de vagas não pode ser menor que isso.</p>
                : edit && <p className="campo-ajuda" id="vagas-m">{matriculados} {matriculados === 1 ? 'aluno matriculado' : 'alunos matriculados'} hoje.</p>}
            </div>
          </section>
        </div>
        <footer>
          <p className={temErro ? 'status-form erro' : completo && !edit ? 'status-form ok' : 'status-form'} role="status">{status}</p>
          <span className="espaco" />
          <Botao tipo="secundario" onClick={tentarSair}>Cancelar</Botao>
          <Botao submit disabled={edit ? !(pronto && mudou) : !pronto}>{edit ? 'Salvar alterações' : 'Cadastrar turma'}</Botao>
        </footer>
      </form>
      {confirmarSalvar && edit && (
        <JanelaConfirmacao titulo={`Salvar alterações em ${edit.nome}?`} texto={`${matriculados} ${matriculados === 1 ? 'aluno está' : 'alunos estão'} nesta turma e vão ver as mudanças. Você mudou:`} icone="salvar" fechar={() => setConfirmarSalvar(false)} largura={640}>
          <ul className="lista-compacta">{mudancas.map(k => <li key={k}>{ROTULOS[k]}</li>)}</ul>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setConfirmarSalvar(false)}>Continuar editando</Botao>
            <Botao largo icone="salvar" onClick={() => { setConfirmarSalvar(false); salvar(); }}>Salvar alterações</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
      {sair && (
        <JanelaConfirmacao titulo={edit ? 'Sair sem salvar?' : 'Sair sem cadastrar?'} texto={edit ? 'Você mudou dados da turma. Se sair agora, as mudanças não serão guardadas.' : 'Você já preencheu dados da nova turma. Se sair agora, eles não serão guardados.'} icone="alerta" fechar={() => setSair(false)} largura={640}>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setSair(false)}>{edit ? 'Continuar editando' : 'Continuar preenchendo'}</Botao>
            <Botao tipo="perigo-cheio" largo onClick={() => nav(voltarPara)}>{edit ? 'Sair sem salvar' : 'Sair sem cadastrar'}</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
    </Pagina>
  );
}
