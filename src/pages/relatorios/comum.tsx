import { useState } from 'react';
import { Botao } from '../../components/Botao';
import { BotoesJanela, JanelaConfirmacao } from '../../components/Janela';
import { Campo, CampoSelect, GrupoOpcoes } from '../../components/Campo';
import { CATALOGO, gerarRelatorio, tipoDe } from '../../data/relatorios';
import type { ParamsRelatorio } from '../../data/relatorios';
import { useStore } from '../../store/store';
import { anosDaTurma, mesesDaTurmaNoAno } from '../../data/turmas';
import { hoje, mascaraData, mesNome, ultimosMeses } from '../../utils/datas';
import type { RelatorioGerado } from '../../data/tipos';
import { Logo } from '../../components/Ilustracao';

export function TabelaImpressao({ r }: { r: RelatorioGerado }) {
  if (r.documento) {
    return (
      <div className="relatorio-impresso declaracao-impressa">
        <header className="declaracao-cabeca"><Logo tam={64} /><div><b>Casa da Infância Estrela da Manhã</b><small>Organização da sociedade civil</small></div></header>
        <h1>{r.titulo}</h1>
        {r.documento.paragrafos.map((p, i) => <p key={i}>{p}</p>)}
        <p className="declaracao-data">{r.documento.data}.</p>
        <div className="declaracao-assinatura"><span /><b>{r.documento.assina}</b><small>{r.documento.cargo}</small></div>
      </div>
    );
  }
  if (r.secoes?.length) {
    return (
      <div className="relatorio-impresso">
        <h1>{r.titulo}</h1>
        <p>{r.detalhe}</p>
        {r.secoes.map(sec => (
          <section key={sec.subtitulo} className={`relatorio-secao ${sec.linhas.length <= 24 ? 'manter-junto' : ''}`}>
            <h2>{sec.subtitulo}</h2>
            <table>
              <thead><tr>{sec.colunas.map(c => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{sec.linhas.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </section>
        ))}
      </div>
    );
  }
  return (
    <div className="relatorio-impresso">
      <h1>{r.titulo}</h1>
      <p>{r.detalhe}</p>
      <table>
        <thead><tr>{r.colunas.map(c => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{r.linhas.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Janelas de gerar relatório, abertas pelos atalhos. */
export function JanelaGerar({ tipo, fechar, gerar, turmaInicial, alunoInicial, de = '/relatorios' }: { tipo: string; fechar: () => void; gerar: (p: ParamsRelatorio) => void; turmaInicial?: string; alunoInicial?: string; de?: string }) {
  const { s } = useStore();
  const agora = new Date();
  const ano = agora.getFullYear();
  const meses = ultimosMeses(12);
  const turmas = s.turmas.filter(t => t.ativa);
  const alunosAtivos = s.alunos.filter(a => a.status !== 'Inativo').sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  const [turmaId, setTurmaId] = useState(turmaInicial ?? turmas.find(t => t.id === 'teatro')?.id ?? turmas[0]?.id ?? '');
  const turmaSel = turmas.find(t => t.id === turmaId) ?? turmas[0];
  const anosFreq = turmaSel ? anosDaTurma(turmaSel).map(String) : [String(ano)];
  const opcoesAnoFreq = anosFreq.length > 1 ? ['Todos os anos', ...anosFreq] : anosFreq;
  const [anoFreq, setAnoFreq] = useState(anosFreq.includes(String(ano)) ? String(ano) : anosFreq[0]);
  const anoEfetivo = opcoesAnoFreq.includes(anoFreq) ? anoFreq : opcoesAnoFreq[0];
  const mesesDoAno = turmaSel && anoEfetivo !== 'Todos os anos' ? mesesDaTurmaNoAno(turmaSel, +anoEfetivo).map(mesNome) : [];
  const TODOS_MESES = 'Todos os meses (lista completa)';
  const opcoesMesFreq = anoEfetivo === 'Todos os anos' ? [TODOS_MESES] : [TODOS_MESES, ...mesesDoAno];
  const mesAtualNome = mesNome(agora.getMonth());
  const [mesFreq, setMesFreq] = useState(mesesDoAno.includes(mesAtualNome) ? mesAtualNome : opcoesMesFreq[0]);
  const mesEfetivo = opcoesMesFreq.includes(mesFreq) ? mesFreq : opcoesMesFreq[0];
  const [mes, setMes] = useState(meses[0]);
  const [alunoId, setAlunoId] = useState(alunoInicial ?? '');
  const [outraData, setOutraData] = useState('');
  const [quando, setQuando] = useState(`Hoje (${hoje()})`);
  const [tipoTurma, setTipoTurma] = useState('Todos');
  const [anoSel, setAnoSel] = useState(String(ano));
  const [semestre, setSemestre] = useState('2º semestre');
  const [campanha, setCampanha] = useState(`Natal ${ano}`);
  const [periodo, setPeriodo] = useState('Trimestre');
  const [trimestre, setTrimestre] = useState(`3º trimestre de ${ano} (jul a set)`);
  const semestres = [`1º semestre de ${ano}`, `2º semestre de ${ano}`, `1º semestre de ${ano - 1}`, `2º semestre de ${ano - 1}`];
  const [semestreAno, setSemestreAno] = useState(semestres[agora.getMonth() < 6 ? 0 : 1]);
  const [anoPref, setAnoPref] = useState(String(ano));
  const titulos: Record<string, [string, string, string]> = {
    frequencia: ['Gerar frequência de turma', 'Escolha a turma, o ano e o mês (ou gere a lista completa).', 'chamada'],
    ativos: ['Gerar lista de alunos ativos', 'Escolha a data e o tipo de turma que entram na lista.', 'alunos'],
    turmas: ['Gerar lista de turmas', 'Escolha o ano e o semestre das turmas.', 'turmas'],
    natal: ['Gerar relatório da Operação Natal', 'Escolha o ano da campanha.', 'presente'],
    prefeitura: ['Gerar prestação de contas', 'Escolha o período que a Prefeitura pediu.', 'prefeitura'],
    declaracoes: ['Gerar declaração de matrícula', 'Escolha o aluno e o semestre. A declaração sai só com os dados dele.', 'documento'],
    autorizacoes: ['Gerar autorizações de retirada', 'Escolha o aluno.', 'autorizados'],
    saude: ['Gerar alergias e saúde da turma', 'Lista as alergias e condições de saúde de cada aluno da turma.', 'saude'],
  };
  const cat = tipoDe(tipo);
  const [tit, sub] = titulos[tipo] ?? [`Gerar ${cat.nome.toLowerCase()}`, undefined];
  const precisaAluno = tipo === 'declaracoes' || tipo === 'autorizacoes';
  const enviar = () => {
    let p = '';
    if (tipo === 'frequencia') p = anoEfetivo === 'Todos os anos' ? 'Lista completa' : mesEfetivo === TODOS_MESES ? `Todos os meses de ${anoEfetivo}` : `${mesEfetivo} de ${anoEfetivo}`;
    if (tipo === 'ativos') p = quando.startsWith('Hoje') ? hoje() : quando === 'Início do semestre' ? `01/07/${ano}` : outraData;
    if (tipo === 'turmas' || tipo === 'oficinas') p = `${semestre} de ${anoSel}`;
    if (tipo === 'natal') p = campanha;
    if (tipo === 'prefeitura') p = periodo === 'Trimestre' ? trimestre : periodo === 'Mês' ? mes : periodo === 'Semestre' ? semestreAno : `Ano de ${anoPref}`;
    if (tipo === 'declaracoes') p = semestreAno;
    gerar({ tipo, turmaId, periodo: p, modalidade: tipoTurma, de, aluno: precisaAluno ? alunoId : undefined });
  };
  return (
    <JanelaConfirmacao titulo={tit} texto={sub} icone={cat.icone} fechar={fechar} largura={720}>
      <div className="pilha">
        {tipo === 'saude' && <CampoSelect rotulo="Turma" obrigatorio valor={turmaId} onChange={setTurmaId} opcoes={turmas.map(t => ({ v: t.id, t: t.nome }))} />}
        {tipo === 'frequencia' && <>
          <CampoSelect rotulo="Turma" obrigatorio valor={turmaId} onChange={setTurmaId} opcoes={turmas.map(t => ({ v: t.id, t: t.nome }))} />
          <div className="linha-2 igual">
            <CampoSelect rotulo="Ano" obrigatorio valor={anoEfetivo} onChange={setAnoFreq} opcoes={opcoesAnoFreq} />
            <CampoSelect rotulo="Mês" obrigatorio valor={mesEfetivo} onChange={setMesFreq} opcoes={opcoesMesFreq} />
          </div>
        </>}
        {precisaAluno && (
          <CampoSelect rotulo="Aluno" obrigatorio vazio="Escolha o aluno" valor={alunoId} onChange={setAlunoId} opcoes={alunosAtivos.map(a => ({ v: a.id, t: a.nome }))} />
        )}
        {tipo === 'declaracoes' && <CampoSelect rotulo="Semestre" obrigatorio valor={semestreAno} onChange={setSemestreAno} opcoes={semestres} />}
        {tipo === 'ativos' && <>
          <GrupoOpcoes rotulo="Alunos ativos em" obrigatorio valor={quando} onChange={setQuando} opcoes={[`Hoje (${hoje()})`, 'Início do semestre', 'Escolher outra data']} />
          {quando === 'Escolher outra data' && <Campo rotulo="Qual data?" valor={outraData} onChange={setOutraData} mascara={mascaraData} placeholder="dd/mm/aaaa" />}
          <GrupoOpcoes rotulo="Tipo de turma" obrigatorio valor={tipoTurma} onChange={setTipoTurma} opcoes={['Todos', 'Educação Infantil', 'Contraturno', 'Oficinas']} />
        </>}
        {(tipo === 'turmas' || tipo === 'oficinas') && <>
          <GrupoOpcoes rotulo="Ano" obrigatorio valor={anoSel} onChange={setAnoSel} opcoes={[String(ano), String(ano - 1)]} />
          <GrupoOpcoes rotulo="Semestre" obrigatorio valor={semestre} onChange={setSemestre} opcoes={['1º semestre', '2º semestre', 'Ano todo']} />
        </>}
        {tipo === 'natal' && <>
          <CampoSelect rotulo="Campanha" obrigatorio valor={campanha} onChange={setCampanha} opcoes={Array.from({ length: 5 }, (_, i) => `Natal ${ano - i}`)} />
          <p className="nota-janela">O relatório traz as crianças da campanha e as famílias que vão retirar os presentes.</p>
        </>}
        {tipo === 'prefeitura' && <>
          <GrupoOpcoes rotulo="Período" obrigatorio valor={periodo} onChange={setPeriodo} opcoes={['Mês', 'Trimestre', 'Semestre', 'Ano']} />
          {periodo === 'Trimestre' && <CampoSelect rotulo="Qual trimestre?" obrigatorio valor={trimestre} onChange={setTrimestre} opcoes={[`1º trimestre de ${ano} (jan a mar)`, `2º trimestre de ${ano} (abr a jun)`, `3º trimestre de ${ano} (jul a set)`, `4º trimestre de ${ano} (out a dez)`]} />}
          {periodo === 'Mês' && <CampoSelect rotulo="Qual mês?" obrigatorio valor={mes} onChange={setMes} opcoes={meses} />}
          {periodo === 'Semestre' && <CampoSelect rotulo="Qual semestre?" obrigatorio valor={semestreAno} onChange={setSemestreAno} opcoes={semestres} />}
          {periodo === 'Ano' && <CampoSelect rotulo="Qual ano?" obrigatorio valor={anoPref} onChange={setAnoPref} opcoes={[String(ano), String(ano - 1), String(ano - 2)]} />}
        </>}
      </div>
      <BotoesJanela>
        <Botao tipo="secundario" largo icone="voltar" onClick={fechar}>Voltar</Botao>
        <Botao largo icone="documento" disabled={precisaAluno && !alunoId} onClick={enviar}>Gerar relatório</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}

const OP_NOVOS = () => CATALOGO.map(c => ({ v: c.tipo, t: c.nome }));

export function JanelaAdicionarAtalho({ fechar, inicial, nomeInicial, adicionado }: { fechar: () => void; inicial?: string; nomeInicial?: string; adicionado?: () => void }) {
  const { s, d, aviso } = useStore();
  const opcoes = OP_NOVOS().filter(o => !s.atalhosRel.some(a => a.tipo === o.v) || o.v === inicial);
  const [tipo, setTipo] = useState(inicial ?? opcoes[0]?.v ?? '');
  const [nome, setNome] = useState(nomeInicial ?? (opcoes[0] ? tipoDe(opcoes[0].v).nome : ''));
  return (
    <JanelaConfirmacao titulo="Adicionar atalho" texto="Escolha o relatório que vai ficar nesta tela." icone="adicionar" fechar={fechar} largura={720}>
      <div className="pilha">
        <GrupoOpcoes rotulo="Qual relatório?" obrigatorio valor={tipo} opcoes={opcoes} onChange={v => { setTipo(v); setNome(tipoDe(v).nome); }} />
        <Campo rotulo="Nome no atalho" obrigatorio valor={nome} onChange={setNome} />
      </div>
      <BotoesJanela>
        <Botao tipo="secundario" largo icone="voltar" onClick={fechar}>Voltar</Botao>
        <Botao largo icone="adicionar" disabled={!tipo || !nome.trim()} onClick={() => {
          d({ t: 'atalhosRel', lista: [...s.atalhosRel, { id: `${tipo}-${Date.now()}`, nome: nome.trim(), tipo }] });
          aviso('Atalho adicionado');
          (adicionado ?? fechar)();
        }}>Adicionar atalho</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}

export function useGerar() {
  const { s, d } = useStore();
  return (p: ParamsRelatorio) => { const r = gerarRelatorio(p, s.alunos, s.turmas); d({ t: 'relatorio', relatorio: r }); return r; };
}
