import type { Aluno, AtalhoRel, RelatorioGerado, SecaoRelatorio, Turma } from './tipos';
import { CURTO_MODALIDADE, NOME_MODALIDADE } from './tipos';
import { datasDeAulaNoMes, frequenciaAlunoNasDatas, mesesAtivosDaTurma } from './turmas';
import { dataPorExtenso, idade, hoje, interpretarMesAno, interpretarSemestreAno, mesNome } from '../utils/datas';
import type { NomeIcone } from '../components/icones';

export interface TipoRelatorio { tipo: string; nome: string; sub: string; icone: NomeIcone }
export const CATALOGO: TipoRelatorio[] = [
  { tipo: 'frequencia', nome: 'Frequência de Turma', sub: 'Escolher turma, ano e mês', icone: 'chamada' },
  { tipo: 'ativos', nome: 'Alunos Ativos', sub: 'Escolher a data', icone: 'alunos' },
  { tipo: 'turmas', nome: 'Turmas', sub: 'Escolher semestre e ano', icone: 'turmas' },
  { tipo: 'natal', nome: 'Operação Natal', sub: 'Escolher o ano', icone: 'presente' },
  { tipo: 'prefeitura', nome: 'Prefeitura', sub: 'Escolher o período', icone: 'prefeitura' },
  { tipo: 'declaracoes', nome: 'Declarações de matrícula', sub: 'Escolher um aluno', icone: 'documento' },
  { tipo: 'autorizacoes', nome: 'Autorizações de retirada', sub: 'Escolher um aluno', icone: 'autorizados' },
  { tipo: 'saude', nome: 'Alergias e saúde da turma', sub: 'Escolher a turma', icone: 'saude' },
  { tipo: 'inativos', nome: 'Alunos inativos', sub: 'Escolher a data', icone: 'arquivar' },
  { tipo: 'oficinas', nome: 'Lista de oficinas', sub: 'Escolher semestre e ano', icone: 'turmas' },
];
export const tipoDe = (tipo: string) => CATALOGO.find(c => c.tipo === tipo) ?? CATALOGO[0];

export const atalhosIniciais = (): AtalhoRel[] => CATALOGO.slice(0, 5).map(c => ({ id: c.tipo, nome: c.nome, tipo: c.tipo }));

export function arquivoSeguro(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const nomesTurmas = (a: Aluno, turmas: Turma[]) => a.turmaIds.map(id => turmas.find(t => t.id === id)?.curto).filter(Boolean).join(', ');
const porNome = (x: Aluno, y: Aluno) => x.nome.localeCompare(y.nome, 'pt-BR');

export interface ParamsRelatorio {
  tipo: string; turmaId?: string; periodo?: string; modalidade?: string; incluir?: string[]; formato?: 'PDF' | 'Excel'; de?: string; aluno?: string;
}

/** Monta o relatório sempre a partir do que está no store. */
export function gerarRelatorio(p: ParamsRelatorio, alunos: Aluno[], turmas: Turma[]): RelatorioGerado {
  const formato = p.formato ?? 'PDF';
  const ext = formato === 'PDF' ? 'pdf' : 'csv';
  const de = p.de ?? '/relatorios';
  const periodo = p.periodo ?? '';
  const pronto = (titulo: string, detalhe: string, base: string, colunas: string[], linhas: string[][], aviso?: string): RelatorioGerado => ({
    tipo: p.tipo, titulo, detalhe, arquivo: `${base}.${ext}`, formato, colunas, linhas, de, aviso,
  });
  switch (p.tipo) {
    case 'frequencia': {
      const turma = turmas.find(t => t.id === p.turmaId) ?? turmas[0];
      const inc = p.incluir ?? ['Nome e idade', 'Presença por dia', 'Espaço para assinatura'];
      const membros = alunos.filter(a => a.turmaIds.includes(turma.id)).sort(porNome);
      const dia = inc.includes('Presença por dia');
      const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
      const montarMes = (mes: number, ano: number): SecaoRelatorio => {
        const datas = datasDeAulaNoMes(turma, mes, ano);
        const colunas = ['Aluno', ...(inc.includes('Nome e idade') ? ['Idade'] : []), ...(dia ? datas.map(d => d.slice(0, 5)) : []), 'Freq.', ...(inc.includes('Telefone do responsável') ? ['Telefone'] : []), ...(inc.includes('Espaço para assinatura') ? ['Assinatura'] : [])];
        const linhas = membros.map(a => {
          const fr = frequenciaAlunoNasDatas(turma, a.id, datas);
          return [a.nome, ...(inc.includes('Nome e idade') ? [String(idade(a.nascimento) ?? '')] : []),
            ...(dia ? datas.map(d => { const m = turma.chamadas[d]?.[a.id]?.m; return m === 'P' ? 'P' : m === 'F' ? 'F' : m === 'J' ? 'J' : ''; }) : []),
            fr === null ? '-' : `${fr}%`, ...(inc.includes('Telefone do responsável') ? [a.responsaveis[0]?.telefone ?? ''] : []), ...(inc.includes('Espaço para assinatura') ? [''] : [])];
        });
        return { subtitulo: `${cap(mesNome(mes))} de ${ano}`, colunas, linhas };
      };
      const mesAno = interpretarMesAno(periodo);
      if (mesAno) {
        const sec = montarMes(mesAno.mes, mesAno.ano);
        return pronto('Frequência de turma', `Frequência de turma · ${turma.nome} · ${periodo}`, `Frequencia_${arquivoSeguro(turma.nome)}_${arquivoSeguro(periodo)}`, sec.colunas, sec.linhas,
          'Depois de assinada, guarde a folha impressa na pasta da turma.');
      }
      // Lista completa (todos os meses do ano, do semestre ou de toda a turma), com uma tabela por mês empilhada.
      const semAno = interpretarSemestreAno(periodo);
      const todosAno = /^Todos os meses de (\d{4})$/i.exec(periodo);
      const listaMeses = semAno
        ? mesesAtivosDaTurma(turma, semAno.ano, semAno.semestre)
        : todosAno
          ? mesesAtivosDaTurma(turma, +todosAno[1])
          : mesesAtivosDaTurma(turma);
      const mesesUsar = listaMeses.length ? listaMeses : [{ mes: new Date().getMonth(), ano: new Date().getFullYear() }];
      const secoes = mesesUsar.map(({ mes, ano }) => montarMes(mes, ano));
      const avisoLista = listaMeses.length
        ? 'Depois de assinada, guarde a folha impressa na pasta da turma.'
        : 'Nenhuma aula prevista ou registrada no período escolhido; mostrando o mês atual.';
      const r = pronto('Frequência de turma', `Frequência de turma · ${turma.nome} · ${periodo || 'Lista completa'} (${secoes.length} ${secoes.length === 1 ? 'mês' : 'meses'})`,
        `Frequencia_${arquivoSeguro(turma.nome)}_${arquivoSeguro(periodo || 'Completa')}`, secoes[0].colunas, secoes[0].linhas, avisoLista);
      return { ...r, secoes };
    }
    case 'ativos': {
      const lista = alunos.filter(a => a.status === 'Ativo' && (
        !p.modalidade || p.modalidade === 'Todos' ||
        NOME_MODALIDADE[a.modalidade] === p.modalidade ||
        a.turmaIds.some(id => { const t = turmas.find(x => x.id === id); return !!t && NOME_MODALIDADE[t.modalidade] === p.modalidade; })
      )).sort(porNome);
      return pronto('Alunos ativos', `Alunos ativos · ${p.modalidade ?? 'Todos'} · ${periodo || hoje()} · ${lista.length} alunos`, `Alunos-Ativos_${arquivoSeguro(periodo || hoje())}`,
        ['Aluno', 'Idade', 'Modalidade', 'Turmas', 'Responsável', 'Telefone'],
        lista.map(a => [a.nome, String(idade(a.nascimento) ?? ''), CURTO_MODALIDADE[a.modalidade], nomesTurmas(a, turmas), a.responsaveis[0]?.nome ?? '', a.responsaveis[0]?.telefone ?? '']));
    }
    case 'inativos': {
      const lista = alunos.filter(a => a.status === 'Inativo').sort(porNome);
      return pronto('Alunos inativos', `Alunos inativos · ${lista.length} alunos`, 'Alunos-Inativos', ['Aluno', 'Modalidade', 'Saída', 'Motivo'],
        lista.map(a => [a.nome, CURTO_MODALIDADE[a.modalidade], a.desativacao?.data ?? '', a.desativacao?.motivo ?? '']));
    }
    case 'turmas':
    case 'oficinas': {
      const lista = turmas.filter(t => p.tipo === 'turmas' || t.modalidade === 'oficinas');
      return pronto(p.tipo === 'turmas' ? 'Lista de turmas' : 'Lista de oficinas', `${p.tipo === 'turmas' ? 'Turmas' : 'Oficinas'} · ${periodo} · ${lista.length} turmas`, `${p.tipo === 'turmas' ? 'Turmas' : 'Oficinas'}_${arquivoSeguro(periodo)}`,
        ['Turma', 'Professor(a)', 'Modalidade', 'Alunos', 'Vagas', 'Situação'],
        lista.map(t => [t.nome, t.professor, CURTO_MODALIDADE[t.modalidade], String(alunos.filter(a => a.turmaIds.includes(t.id)).length), String(t.vagas), t.ativa ? 'Ativa' : 'Inativa']));
    }
    case 'natal': {
      const lista = alunos.filter(a => a.status === 'Ativo').sort(porNome);
      return pronto('Operação Natal', `${periodo} · ${lista.length} crianças`, `Operacao-Natal_${arquivoSeguro(periodo)}`, ['Criança', 'Idade', 'Roupa / sapato', 'Quem retira', 'Telefone'],
        lista.map(a => [a.nome, String(idade(a.nascimento) ?? ''), a.roupa, a.responsaveis[0]?.nome ?? '', a.responsaveis[0]?.telefone ?? '']));
    }
    case 'prefeitura': {
      const ativos = alunos.filter(a => a.status === 'Ativo');
      const linhas = (['infantil', 'contraturno', 'oficinas'] as const).map(m => {
        const ts = turmas.filter(t => t.modalidade === m && t.ativa);
        return [NOME_MODALIDADE[m], String(ts.length), String(ativos.filter(a => a.modalidade === m).length)];
      });
      linhas.push(['Total', String(turmas.filter(t => t.ativa).length), String(ativos.length)]);
      return pronto('Prestação de contas', `Prestação de contas · ${periodo}`, `Prestacao-de-Contas_${arquivoSeguro(periodo)}`, ['Modalidade', 'Turmas ativas', 'Alunos ativos'], linhas);
    }
    case 'saude': {
      const turma = turmas.find(t => t.id === p.turmaId) ?? turmas[0];
      const lista = alunos.filter(a => a.turmaIds.includes(turma.id) && a.status !== 'Inativo').sort(porNome);
      const com = lista.filter(a => a.alergia || a.condicao).length;
      return pronto('Alergias e saúde da turma', `Alergias e saúde · ${turma.nome} · ${com} de ${lista.length} alunos com alguma informação`, `Saude_${arquivoSeguro(turma.nome)}`,
        ['Aluno', 'Idade', 'Alergia', 'Condição de saúde', 'Contato de emergência'],
        lista.map(a => [a.nome, String(idade(a.nascimento) ?? ''), a.alergia || 'Nenhuma informada', a.condicao || '-', a.emergencia[0] ? `${a.emergencia[0].nome} ${a.emergencia[0].telefone}` : '']),
        'Leve uma cópia em passeios e atividades fora da sala.');
    }
    case 'autorizacoes': {
      const lista = alunos.filter(a => a.status !== 'Inativo' && (!p.aluno || a.id === p.aluno)).sort(porNome);
      const um = p.aluno && lista[0];
      return pronto('Autorizações de retirada', um ? `Autorizações de retirada · ${lista[0].nome}` : `Autorizações de retirada · ${lista.length} alunos`, um ? `Autorizacoes_${arquivoSeguro(lista[0].nome)}` : 'Autorizacoes-de-Retirada', ['Criança', 'Pode buscar', 'Documento'],
        lista.flatMap(a => a.autorizados.map(x => [a.nome, `${x.nome} (${x.parentesco})`, x.documento])));
    }
    default: {
      const lista = alunos.filter(a => a.status !== 'Inativo' && (!p.aluno || a.id === p.aluno)).sort(porNome);
      const um = p.aluno && lista[0];
      const quando = periodo ? ` · ${periodo}` : '';
      const r = pronto('Declaração de matrícula', um ? `Declaração de matrícula · ${lista[0].nome}${quando}` : `Declaração de matrícula · ${lista.length} alunos${quando}`,
        um ? `Declaracao-de-Matricula_${arquivoSeguro(lista[0].nome)}_${arquivoSeguro(periodo)}` : 'Declaracoes-de-Matricula', ['Aluno', 'Modalidade', 'Turmas', 'Período', 'Emitida em'],
        lista.map(a => [a.nome, CURTO_MODALIDADE[a.modalidade], nomesTurmas(a, turmas), periodo || '-', hoje()]));
      if (!um) return r;
      // Think Aloud: a declaração precisa ser um documento formal, com texto, data e assinatura.
      const a = lista[0];
      const f = a.sexo === 'Feminino';
      const ts = a.turmaIds.map(id => turmas.find(t => t.id === id)).filter(Boolean) as Turma[];
      const onde = ts.length ? `, ${ts.length === 1 ? 'na turma' : 'nas turmas'} ${ts.map(t => t.nome).join(' e ')}` : '';
      const doc = a.responsaveis[0];
      return { ...r, documento: {
        paragrafos: [
          `Declaramos, para os devidos fins, que ${a.nome}, ${f ? 'nascida' : 'nascido'} em ${a.nascimento}${doc ? `, ${f ? 'filha' : 'filho'} de ${doc.nome}` : ''}, está ${f ? 'regularmente matriculada' : 'regularmente matriculado'} na Casa da Infância Estrela da Manhã, na modalidade ${NOME_MODALIDADE[a.modalidade]}${onde}, no ${periodo || 'período atual'}.`,
          'Por ser verdade, firmamos a presente declaração.',
        ],
        data: dataPorExtenso(hoje()), assina: 'Mariana Souza', cargo: 'Coordenação · Casa da Infância Estrela da Manhã',
      } };
    }
  }
}

export function paginasRelatorio(r: RelatorioGerado) {
  if (!r.secoes?.length) return Math.max(1, Math.ceil(r.linhas.length / 34));
  // Mesma regra de quebra de gerarPdfSecoes: nunca separa cabeçalho da 1ª linha da tabela.
  let paginas = 1, y = 748;
  for (let s = 0; s < r.secoes.length; s++) {
    const sec = r.secoes[s];
    const gap = s > 0 && y < 780 ? 16 : 0;
    if (y - gap - 58 < 55) { paginas++; y = 790; } else y -= gap;
    y -= 38; // subtítulo + cabeçalho
    for (let i = 0; i < sec.linhas.length; i++) {
      if (y < 55) { paginas++; y = 790 - 38; }
      y -= 20;
    }
  }
  return paginas;
}
