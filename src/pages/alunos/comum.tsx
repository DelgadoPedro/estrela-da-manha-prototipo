import { useState } from 'react';
import { comTitulo, horariosTexto } from '../turmas/comum';
import { useStore } from '../../store/store';
import { CaixaAviso } from '../../components/Lista';
import type { Aluno, Turma } from '../../data/tipos';
import { Botao } from '../../components/Botao';
import { BotoesJanela, JanelaConfirmacao } from '../../components/Janela';
import { Campo, CampoSelect } from '../../components/Campo';
import { Icone } from '../../components/Icone';
import { dataValida, hoje, mascaraData } from '../../utils/datas';

export const turmaPrincipal = (a: Aluno, turmas: Turma[]) =>
  turmas.find(t => t.id === a.turmaIds.find(id => turmas.find(x => x.id === id)?.modalidade === a.modalidade)) ?? turmas.find(t => a.turmaIds.includes(t.id));

export const turmasDoAluno = (a: Aluno, turmas: Turma[]) => a.turmaIds.map(id => turmas.find(t => t.id === id)).filter(Boolean) as Turma[];

export function rotuloEtiquetaTurma(t: Turma) {
  if (t.modalidade === 'infantil') return `Ed. Infantil · ${t.curto}`;
  if (t.modalidade === 'contraturno') return `Contraturno · ${t.curto}`;
  return t.nome;
}
export function juntarNomes(l: string[]) {
  if (l.length <= 1) return l[0] ?? '';
  return `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
}
/** O que falta no cadastro do aluno: matrícula sem concluir e documentos pendentes. */
export function pendenciasAluno(a: Aluno): string[] {
  const l: string[] = [];
  if (a.rascunho) {
    const total = a.modalidade === 'infantil' ? 6 : 5;
    l.push(`Matrícula sem concluir: parou na etapa ${a.rascunho.etapa} de ${total}`);
  }
  for (const x of a.documentos) if (x.situacao === 'Pendente' && !(x.nome === 'CPF da criança' && a.cpf)) l.push(x.nome);
  if (!a.cpf && !a.documentos.some(x => x.nome === 'CPF da criança')) l.push('CPF da criança');
  return l;
}
export function linhaIrmao(a: Aluno, turmas: Turma[]) {
  const t = turmaPrincipal(a, turmas);
  return t ? `${a.nome} · ${rotuloEtiquetaTurma(t)}` : a.nome;
}
/** Guarda de onde a pessoa abriu a ficha, para o Voltar (e o Editar) retornarem ao mesmo lugar. */
export function guardarOrigem(id: string, de: string) { try { sessionStorage.setItem(`origem-ficha-${id}`, de); } catch { /* sem memória da origem */ } }
export function lerOrigem(id: string) { try { return sessionStorage.getItem(`origem-ficha-${id}`) ?? '/alunos'; } catch { return '/alunos'; } }

/** Adicionar o aluno a uma turma a partir da ficha (Think Aloud: tentaram por aqui e não havia como). */
export function JanelaAdicionarTurma({ aluno, fechar }: { aluno: Aluno; fechar: () => void }) {
  const { s, d, aviso } = useStore();
  const [turmaId, setTurmaId] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const livres = (t: Turma) => t.vagas - s.alunos.filter(a => a.turmaIds.includes(t.id)).length;
  const op = s.turmas.filter(t => t.ativa && !aluno.turmaIds.includes(t.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map(t => ({ v: t.id, t: `${t.nome} · ${livres(t) > 0 ? `${livres(t)} ${livres(t) === 1 ? 'vaga' : 'vagas'}` : 'sem vagas'}`, disabled: livres(t) <= 0 }));
  const t = s.turmas.find(x => x.id === turmaId);
  if (confirmar && t) {
    return (
      <JanelaConfirmacao key="confirmar" titulo={`Adicionar ${aluno.nome} à ${t.nome}?`} texto={`Depois disso, ${livres(t) - 1 === 1 ? 'resta 1 vaga' : `restam ${livres(t) - 1} vagas`}.`} icone="adicionar" fechar={fechar} largura={640}>
        <CaixaAviso icone="info" titulo="Dias e horários da turma" texto={`${horariosTexto(t)} · ${comTitulo(t.professor)}`} />
        <BotoesJanela>
          <Botao tipo="secundario" largo onClick={() => setConfirmar(false)}>Voltar</Botao>
          <Botao largo icone="adicionar" onClick={() => { d({ t: 'adicionarNaTurma', alunoId: aluno.id, turmaId: t.id }); aviso(`${aluno.nome} entrou na ${t.nome}`); fechar(); }}>Adicionar à turma</Botao>
        </BotoesJanela>
      </JanelaConfirmacao>
    );
  }
  return (
    <JanelaConfirmacao key="escolher" titulo={`Adicionar ${aluno.nome} a uma turma`} texto="Escolha a turma. As que estão sem vaga aparecem desligadas." icone="turmas" fechar={fechar} largura={640}>
      <CampoSelect rotulo="Turma" obrigatorio vazio="Escolha a turma" valor={turmaId} onChange={setTurmaId} opcoes={op} ajuda={t ? `Aulas: ${horariosTexto(t)}` : undefined} />
      <BotoesJanela>
        <Botao tipo="secundario" largo onClick={fechar}>Cancelar</Botao>
        <Botao largo icone="adicionar" disabled={!t} onClick={() => setConfirmar(true)}>Continuar</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}

// TODO(design): o Figma só mostra "Mudou de cidade" como motivo. As outras opções são provisórias.
const MOTIVOS = ['Mudou de cidade', 'Mudou de escola', 'Família pediu a saída', 'Outro'];

export function JanelaDesativar({ alunos, turmas, fechar, confirmar }: { alunos: Aluno[]; turmas: Turma[]; fechar: () => void; confirmar: (data: string, motivo: string) => void }) {
  const [data, setData] = useState(hoje());
  const [motivo, setMotivo] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [lista, setLista] = useState(false);
  const um = alunos.length === 1;
  const enviar = () => {
    const e: Record<string, string> = {};
    if (!dataValida(data)) e.data = 'Escreva a data no formato dd/mm/aaaa.';
    if (!motivo) e.motivo = 'Escolha um motivo.';
    setErros(e);
    if (!Object.keys(e).length) confirmar(data, motivo);
  };
  return (
    <JanelaConfirmacao titulo={um ? `Desativar ${alunos[0].nome}?` : `Desativar ${alunos.length} alunos?`} texto="Use quando o aluno sai da ONG. A ficha e o histórico continuam guardados, e dá para reativar depois." icone="arquivar" perigo fechar={fechar}>
      {!um && <ListaExibir alunos={alunos} turmas={turmas} aberta={lista} alternar={() => setLista(!lista)} />}
      <div className="linha-2">
        <Campo rotulo="Data da saída" obrigatorio valor={data} onChange={setData} mascara={mascaraData} erro={erros.data} />
        <CampoSelect rotulo="Motivo" obrigatorio valor={motivo} onChange={setMotivo} opcoes={MOTIVOS} vazio="Escolha um motivo" erro={erros.motivo} />
      </div>
      <BotoesJanela>
        <Botao tipo="secundario" largo onClick={fechar}>Cancelar ação</Botao>
        <Botao tipo="perigo-cheio" largo onClick={enviar}>{um ? 'Desativar aluno' : 'Desativar alunos'}</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}
function ListaExibir({ alunos, turmas, aberta, alternar }: { alunos: Aluno[]; turmas: Turma[]; aberta: boolean; alternar: () => void }) {
  return (
    <div className="exibir-alunos">
      <button type="button" className="link-botao" aria-expanded={aberta} onClick={alternar}><Icone nome="abaixo" tam={18} />{aberta ? 'Ocultar alunos' : `Exibir alunos (${alunos.length})`}</button>
      {aberta && <ul>{alunos.map(a => <li key={a.id}>{a.nome} · {turmaPrincipal(a, turmas)?.curto ?? 'Sem turma'}</li>)}</ul>}
    </div>
  );
}
export function JanelaRemover({ alunos, turmas, fechar, confirmar, desativar }: { alunos: Aluno[]; turmas: Turma[]; fechar: () => void; confirmar: () => void; desativar: () => void }) {
  const [lista, setLista] = useState(false);
  const um = alunos.length === 1;
  return (
    <JanelaConfirmacao titulo={um ? `Remover ${alunos[0].nome}?` : `Remover ${alunos.length} alunos?`} texto={`Remover apaga ${um ? 'a ficha e o histórico' : 'as fichas e o histórico'} para sempre. Use só para cadastro feito por engano. Se ${um ? 'o aluno saiu' : 'os alunos saíram'} da ONG, desative.`} icone="lixeira" perigo fechar={fechar}>
      <ListaExibir alunos={alunos} turmas={turmas} aberta={lista} alternar={() => setLista(!lista)} />
      <BotoesJanela>
        <Botao tipo="secundario" largo onClick={fechar}>Cancelar ação</Botao>
        <Botao tipo="secundario" largo onClick={desativar}>Desativar em vez disso</Botao>
        <Botao tipo="perigo-cheio" largo onClick={confirmar}>{um ? 'Remover aluno' : 'Remover alunos'}</Botao>
      </BotoesJanela>
    </JanelaConfirmacao>
  );
}
