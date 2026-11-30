import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { BarraCaminho, Pagina } from '../../components/Layout';
import { Botao } from '../../components/Botao';
import { Campo, CampoSelect, GrupoOpcoes } from '../../components/Campo';
import { EtiquetaPendente } from '../../components/Etiqueta';
import { BotoesJanela, JanelaConfirmacao } from '../../components/Janela';
import { JanelaDesativar, MOTIVOS_DESATIVACAO, juntarNomes, lerOrigem, rotuloEtiquetaTurma, turmaPrincipal } from './comum';
import { CamposEndereco } from './CamposEndereco';
import { TIPOS_DOCUMENTO, comporEndereco, separarEndereco, dataValida, hoje, idadeTexto, idade, lerDocumento, mascaraCPF, mascaraData, mascaraDocumento, mascaraTelefone } from '../../utils/datas';
import { NOME_MODALIDADE } from '../../data/tipos';
import type { Aluno, Modalidade } from '../../data/tipos';
import type { PartesEndereco } from '../../utils/datas';

type Parte = 'modalidade' | 'dados' | 'saude' | 'responsaveis' | 'documentos' | 'saida';
const PARTES_BASE: { id: Parte; nome: string }[] = [
  { id: 'modalidade', nome: 'Modalidade e turma' }, { id: 'dados', nome: 'Dados da criança' }, { id: 'saude', nome: 'Saúde' },
  { id: 'responsaveis', nome: 'Responsáveis' }, { id: 'documentos', nome: 'Documentos' },
];
const ROTULOS: Record<string, string> = {
  nome: 'Nome', nascimento: 'Data de nascimento', sexo: 'Sexo', cpf: 'CPF', endereco: 'Endereço', escola: 'Escola regular',
  modalidade: 'Modalidade', turma: 'Turma', alergia: 'Alergia', condicao: 'Condição de saúde',
  saidaData: 'Data da saída', saidaMotivo: 'Motivo da saída',
};
const parteDe = (k: string): Parte => (k.startsWith('r') && /^r\d/.test(k) ? 'responsaveis' : k.startsWith('doc') ? 'documentos' : k.startsWith('saida') ? 'saida' : k === 'modalidade' || k === 'turma' ? 'modalidade' : k === 'alergia' || k === 'condicao' ? 'saude' : 'dados');

function planificar(a: Aluno, turmaId: string) {
  const v: Record<string, string> = { nome: a.nome, nascimento: a.nascimento, sexo: a.sexo, endereco: a.endereco, cpf: a.cpf, escola: a.escola, modalidade: a.modalidade, turma: turmaId, alergia: a.alergia, condicao: a.condicao, saidaData: a.desativacao?.data ?? '', saidaMotivo: a.desativacao?.motivo ?? '' };
  a.responsaveis.forEach((r, i) => { v[`r${i}nome`] = r.nome; v[`r${i}parentesco`] = r.parentesco; v[`r${i}telefone`] = r.telefone; v[`r${i}documento`] = r.documento; });
  a.documentos.forEach((x, i) => { v[`doc${i}`] = x.situacao; });
  return v;
}
function rotuloDe(k: string, a: Aluno) {
  const m = /^r(\d+)(\w+)/.exec(k);
  if (m) return `${{ nome: 'Nome', parentesco: 'Parentesco', telefone: 'Telefone', documento: 'Documento' }[m[2]] ?? m[2]} do responsável`;
  if (k.startsWith('doc')) return a.documentos[+k.slice(3)]?.nome ?? 'Documento';
  return ROTULOS[k] ?? k;
}

export default function EditarCadastro() {
  const { id } = useParams();
  const { s, d, aviso } = useStore();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const aluno = s.alunos.find(a => a.id === id)!;
  const principal = aluno ? turmaPrincipal(aluno, s.turmas) : undefined;
  const orig = useMemo(() => (aluno ? planificar(aluno, principal?.id ?? '') : {}), [aluno?.id]);
  const [v, setV] = useState<Record<string, string>>(orig);
  const [qtdResp, setQtdResp] = useState((aluno?.responsaveis.length ?? 0) + (params.get('novo') ? 1 : 0));
  const [tirados, setTirados] = useState<number[]>([]);
  const [docTipo, setDocTipo] = useState<Record<number, string>>({});
  const [parte, setParte] = useState<Parte>((params.get('parte') as Parte) || 'dados');
  const [janela, setJanela] = useState<'sair' | 'desativar' | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [endereco, setEndereco] = useState<PartesEndereco>(() => aluno?.enderecoPartes ?? separarEndereco(aluno?.endereco));
  if (!aluno) return <Pagina><BarraCaminho voltar="/alunos" /></Pagina>;

  const respVisiveis = Array.from({ length: qtdResp }, (_, i) => i).filter(i => !tirados.includes(i));
  const mudou = [...Object.keys(v).filter(k => !tirados.some(i => k.startsWith(`r${i}`)) && (v[k] ?? '') !== (orig[k] ?? '')), ...tirados.filter(i => i < aluno.responsaveis.length).map(i => `tirado${i}`)];
  const nomesMudou = [...new Set(mudou.map(k => (k.startsWith('tirado') ? 'Responsáveis' : rotuloDe(k, aluno))))];
  const set = (k: string, val: string) => { setV(x => ({ ...x, [k]: val })); setErros(e => ({ ...e, [k]: '' })); };
  const antes = (k: string) => ((v[k] ?? '') !== (orig[k] ?? '') ? orig[k] ?? '' : undefined);
  const tagParte = (p: Parte) => {
    const n = mudou.filter(k => (k.startsWith('tirado') ? 'responsaveis' : parteDe(k)) === p).length;
    if (n) return <span className="tag-mudanca">{n} {n === 1 ? 'mudança' : 'mudanças'}</span>;
    let pend = 0;
    if (p === 'dados' && !v.cpf) pend = 1;
    if (p === 'responsaveis') pend = aluno.responsaveis.filter((r, i) => !v[`r${i}documento`] && r).length;
    if (p === 'documentos') pend = aluno.documentos.filter((x, i) => v[`doc${i}`] === 'Pendente' && !(x.nome === 'CPF da criança' && v.cpf)).length;
    return pend ? <EtiquetaPendente texto={`${pend} ${pend === 1 ? 'pendente' : 'pendentes'}`} /> : null;
  };
  const ficha = () => nav(`/alunos/${aluno.id}`, { state: { de: lerOrigem(aluno.id) } });
  const sair = () => (mudou.length ? setJanela('sair') : ficha());
  const setEnd = (p: PartesEndereco) => { setEndereco(p); set('endereco', comporEndereco(p)); };
  const salvar = () => {
    const e: Record<string, string> = {};
    if (!v.nome?.trim()) e.nome = 'Preencha este campo.';
    if (!dataValida(v.nascimento)) e.nascimento = 'Escreva a data no formato dd/mm/aaaa.';
    if (!endereco.rua.trim()) e.endereco = 'Preencha a rua.'; else if (!endereco.numero.trim()) e.endereco = 'Preencha o número (ou escreva s/n).'; else if (!endereco.bairro.trim()) e.endereco = 'Preencha o bairro.';
    if (aluno.status === 'Inativo') {
      if (!dataValida(v.saidaData)) e.saidaData = 'Escreva a data no formato dd/mm/aaaa.';
      if (!v.saidaMotivo) e.saidaMotivo = 'Escolha um motivo.';
    }
    setErros(e);
    if (Object.keys(e).length) { setJanela(null); setParte(parteDe(Object.keys(e)[0])); return; }
    const resp = respVisiveis.map(i => ({ nome: v[`r${i}nome`] ?? '', parentesco: v[`r${i}parentesco`] ?? '', telefone: v[`r${i}telefone`] ?? '', documento: v[`r${i}documento`] ?? '' })).filter(r => r.nome.trim());
    const turmaAntiga = principal?.id;
    const turmaIds = v.turma !== turmaAntiga ? [...aluno.turmaIds.filter(t => t !== turmaAntiga), ...(v.turma ? [v.turma] : [])] : aluno.turmaIds;
    const novo: Aluno = {
      ...aluno, nome: v.nome, nascimento: v.nascimento, sexo: v.sexo, cpf: v.cpf, endereco: v.endereco, enderecoPartes: endereco, escola: v.escola, modalidade: v.modalidade as Modalidade,
      alergia: v.alergia, condicao: v.condicao, responsaveis: resp, turmaIds,
      ...(aluno.status === 'Inativo' ? { desativacao: { data: v.saidaData, motivo: v.saidaMotivo } } : {}),
      documentos: aluno.documentos.map((x, i) => ({ ...x, situacao: (x.nome === 'CPF da criança' && v.cpf ? 'Entregue' : v[`doc${i}`]) as 'Entregue' | 'Pendente' })),
      historico: mudou.length ? [...aluno.historico, { data: new Date().toLocaleDateString('pt-BR'), texto: `Cadastro atualizado: ${juntarNomes(nomesMudou)}.` }] : aluno.historico,
    };
    d({ t: 'salvarAluno', aluno: novo });
    aviso(`Alterações salvas · ${juntarNomes(nomesMudou)} ${nomesMudou.length > 1 ? 'atualizados' : 'atualizado'}`);
    ficha();
  };
  const turmasMod = s.turmas.filter(t => t.modalidade === v.modalidade);
  const idadeAj = () => {
    const i = idade(v.nascimento);
    if (i === null) return undefined;
    const t = turmasMod.find(x => x.id === v.turma);
    return v.modalidade === 'infantil' && t && i <= 6 ? `${idadeTexto(v.nascimento)}. Idade certa para a ${t.curto}.` : `${idadeTexto(v.nascimento)}.`;
  };
  const partes = aluno.status === 'Inativo' ? [...PARTES_BASE, { id: 'saida' as Parte, nome: 'Saída da ONG' }] : PARTES_BASE;
  const motivosSaida = v.saidaMotivo && !MOTIVOS_DESATIVACAO.includes(v.saidaMotivo) ? [v.saidaMotivo, ...MOTIVOS_DESATIVACAO] : MOTIVOS_DESATIVACAO;
  const titulo = (partes.find(p => p.id === parte) ?? partes[0]).nome;
  return (
    <Pagina fixa className="editar">
      <BarraCaminho onVoltar={sair} />
      <div className="titulo-bloco">
        <h1 className="titulo-32">Editar cadastro</h1>
        <p className="subtitulo-16">{aluno.nome} · {principal ? rotuloEtiquetaTurma(principal) : NOME_MODALIDADE[aluno.modalidade]}</p>
      </div>
      <div className="editar-corpo">
        <nav className="menu-partes" aria-label="Partes do cadastro">
          <p>Partes do cadastro</p>
          {partes.map(p => (
            <button key={p.id} type="button" className={p.id === parte ? 'ativo' : ''} aria-current={p.id === parte ? 'true' : undefined} onClick={() => setParte(p.id)}>
              <span>{p.nome}</span>{tagParte(p.id)}
            </button>
          ))}
          <span className="espaco" />
          <div className="saida-ong">
            {aluno.status === 'Inativo'
              ? <Botao tipo="secundario" icone="arquivar" largo onClick={() => { d({ t: 'reativarAluno', id: aluno.id }); aviso(`${aluno.nome} foi reativado`); ficha(); }}>Reativar aluno</Botao>
              : <Botao tipo="perigo" icone="arquivar" largo onClick={() => setJanela('desativar')}>Desativar aluno</Botao>}
          </div>
        </nav>
        <section className="form-editar">
          <header><small>Editando</small><h2>{titulo}</h2></header>
          <div className="form-editar-campos">
            {parte === 'dados' && (
              <div className="grade-2">
                <Campo rotulo="Nome completo" obrigatorio valor={v.nome} onChange={x => set('nome', x)} antes={antes('nome')} erro={erros.nome} />
                <Campo rotulo="Data de nascimento" obrigatorio valor={v.nascimento} onChange={x => set('nascimento', x)} mascara={mascaraData} ajuda={idadeAj()} antes={antes('nascimento')} erro={erros.nascimento} />
                <GrupoOpcoes rotulo="Sexo" valor={v.sexo} onChange={x => set('sexo', x)} opcoes={['Feminino', 'Masculino']} />
                <Campo rotulo="CPF da criança" pendente valor={v.cpf} mascara={mascaraCPF} placeholder="000.000.000-00" onChange={x => set('cpf', x)} antes={antes('cpf')} />
                <Campo rotulo="Escola regular" valor={v.escola} onChange={x => set('escola', x)} antes={antes('escola')} />
                <CamposEndereco valor={endereco} onChange={setEnd} erro={erros.endereco} antes={antes('endereco')} />
              </div>
            )}
            {/* TODO(design): as partes Modalidade e turma, Saúde, Responsáveis e Documentos não têm frame no Figma. Mesmo padrão de Dados da criança. */}
            {parte === 'modalidade' && (
              <div className="grade-2">
                <CampoSelect rotulo="Modalidade" valor={v.modalidade} antes={antes('modalidade') !== undefined ? NOME_MODALIDADE[orig.modalidade as Modalidade] : undefined} onChange={x => { set('modalidade', x); set('turma', ''); }} opcoes={Object.entries(NOME_MODALIDADE).map(([k, t]) => ({ v: k, t }))} />
                <CampoSelect rotulo="Turma" valor={v.turma} vazio="Sem turma" antes={antes('turma') !== undefined ? s.turmas.find(t => t.id === orig.turma)?.nome ?? '' : undefined} onChange={x => set('turma', x)} opcoes={turmasMod.map(t => ({ v: t.id, t: t.nome }))} />
              </div>
            )}
            {parte === 'saude' && (
              <div className="grade-2">
                <Campo rotulo="Alergias" valor={v.alergia} onChange={x => set('alergia', x)} antes={antes('alergia')} ajuda="Escreva todas, separadas por vírgula." />
                <Campo rotulo="Condições de saúde" valor={v.condicao} onChange={x => set('condicao', x)} antes={antes('condicao')} ajuda="Escreva todas, separadas por vírgula." />
              </div>
            )}
            {parte === 'responsaveis' && (
              <div className="pilha">
                {respVisiveis.map((i, n) => {
                  const doc = lerDocumento(v[`r${i}documento`]);
                  const tipo = docTipo[i] ?? doc.tipo;
                  const setDoc = (t: string, numero: string) => set(`r${i}documento`, numero.trim() ? `${t} ${mascaraDocumento(t, numero)}` : '');
                  return (
                    <div className="bloco-resp" key={i}>
                      <div className="bloco-resp-topo">
                        <strong>Responsável {n + 1}</strong>
                        <Botao tipo="discreto" icone="lixeira" disabled={respVisiveis.length === 1} rotulo={`Tirar responsável ${n + 1}`} onClick={() => setTirados([...tirados, i])}>Tirar responsável</Botao>
                      </div>
                      {respVisiveis.length === 1 && <p className="campo-ajuda">O aluno precisa ter pelo menos um responsável. Adicione outro antes de tirar este.</p>}
                      <div className="grade-2">
                        <Campo rotulo="Nome" valor={v[`r${i}nome`] ?? ''} onChange={x => set(`r${i}nome`, x)} antes={antes(`r${i}nome`)} />
                        <Campo rotulo="Parentesco" valor={v[`r${i}parentesco`] ?? ''} onChange={x => set(`r${i}parentesco`, x)} antes={antes(`r${i}parentesco`)} />
                        <Campo rotulo="Telefone" valor={v[`r${i}telefone`] ?? ''} mascara={mascaraTelefone} onChange={x => set(`r${i}telefone`, x)} antes={antes(`r${i}telefone`)} />
                        <div className="doc-resp">
                          <CampoSelect rotulo="Documento" valor={tipo} opcoes={[...TIPOS_DOCUMENTO]} onChange={t => { setDocTipo({ ...docTipo, [i]: t }); setDoc(t, doc.numero); }} />
                          <Campo rotulo="Número" pendente valor={doc.numero} onChange={x => setDoc(tipo, x)} placeholder={tipo === 'CPF' ? '000.000.000-00' : tipo === 'RG' ? '00.000.000-0' : 'Só números'} antes={antes(`r${i}documento`)} />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div><Botao tipo="secundario" icone="adicionar" onClick={() => setQtdResp(qtdResp + 1)}>Adicionar responsável</Botao></div>
              </div>
            )}
            {parte === 'documentos' && (
              <div className="pilha">
                {aluno.documentos.map((x, i) => (
                  <div className="doc-linha" key={x.nome}>
                    <div className="doc-linha-nome"><b>{x.nome}</b>{v[`doc${i}`] === 'Pendente' ? <EtiquetaPendente /> : <span className="etiqueta etiqueta-ativo pilula"><i />Entregue</span>}</div>
                    <GrupoOpcoes rotulo={`Situação de ${x.nome}`} valor={v[`doc${i}`]} onChange={val => set(`doc${i}`, val)} opcoes={['Entregue', 'Pendente']} compacto />
                  </div>
                ))}
              </div>
            )}
            {parte === 'saida' && aluno.status === 'Inativo' && (
              <div className="pilha">
                <div className="campo-dia">
                  <Campo rotulo="Data da saída" obrigatorio valor={v.saidaData} onChange={x => set('saidaData', x)} mascara={mascaraData} antes={antes('saidaData')} erro={erros.saidaData}
                    ajuda={<button type="button" className="link-texto" onClick={() => set('saidaData', hoje())}>Usar data de hoje ({hoje()})</button>} />
                </div>
                <GrupoOpcoes rotulo="Motivo da saída" obrigatorio valor={v.saidaMotivo} onChange={x => set('saidaMotivo', x)} opcoes={motivosSaida} erro={erros.saidaMotivo} />
              </div>
            )}
          </div>
          <footer>
            <p className={mudou.length ? 'contador muda' : 'contador'} role="status">
              {mudou.length ? `${mudou.length} ${mudou.length === 1 ? 'alteração não salva' : 'alterações não salvas'}: ${juntarNomes(nomesMudou)}` : 'Nenhuma alteração ainda'}
            </p>
            <span className="espaco" />
            <Botao tipo="secundario" onClick={sair}>Cancelar</Botao>
            <Botao onClick={salvar} disabled={!mudou.length}>Salvar alterações</Botao>
          </footer>
        </section>
      </div>
      {janela === 'sair' && (
        <JanelaConfirmacao titulo="Sair sem salvar?" texto={`${juntarNomes(nomesMudou)} ${nomesMudou.length > 1 ? 'foram alterados' : 'foi alterado'}.`} icone="alerta" fechar={() => setJanela(null)}>
          <BotoesJanela>
            <Botao tipo="secundario" largo onClick={() => setJanela(null)}>Continuar editando</Botao>
            <Botao tipo="secundario" largo onClick={ficha}>Sair sem salvar</Botao>
            <Botao largo onClick={salvar}>Salvar e sair</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
      {janela === 'desativar' && (
        <JanelaDesativar alunos={[aluno]} turmas={s.turmas} fechar={() => setJanela(null)} confirmar={(data, motivo) => {
          d({ t: 'desativarAlunos', ids: [aluno.id], data, motivo });
          aviso(`${aluno.nome} foi desativado`);
          ficha();
        }} />
      )}
    </Pagina>
  );
}
