import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BarraSuperior, Rodape } from './components/Layout';
import Home from './pages/home/Home';
import ListaAlunos from './pages/alunos/ListaAlunos';
import FichaAluno from './pages/alunos/FichaAluno';
import EditarCadastro from './pages/alunos/EditarCadastro';
import EscolherModalidade from './pages/alunos/EscolherModalidade';
import FormularioMatricula from './pages/alunos/FormularioMatricula';
import MatriculaConcluida from './pages/alunos/MatriculaConcluida';
import FichaImpressao from './pages/alunos/FichaImpressao';
import ModeloEmDesenho from './pages/alunos/ModeloEmDesenho';
import TurmasInicio from './pages/turmas/TurmasInicio';
import ListaTurmas from './pages/turmas/ListaTurmas';
import FormTurma from './pages/turmas/FormTurma';
import PaginaTurma from './pages/turmas/PaginaTurma';
import RelatoriosInicio from './pages/relatorios/RelatoriosInicio';
import RelatorioPersonalizado from './pages/relatorios/RelatorioPersonalizado';
import RelatorioPronto from './pages/relatorios/RelatorioPronto';

function tituloRota(pathname: string) {
  const base = 'Estrela da Manhã';
  if (pathname === '/') return `Início · ${base}`;
  if (pathname.startsWith('/alunos/matricula')) return `Nova matrícula · ${base}`;
  if (/^\/alunos\/[^/]+\/editar$/.test(pathname)) return `Editar cadastro · ${base}`;
  if (/^\/alunos\/[^/]+\/impressao$/.test(pathname)) return `Ficha para assinatura · ${base}`;
  if (/^\/alunos\/[^/]+\/concluida$/.test(pathname)) return `Matrícula concluída · ${base}`;
  if (/^\/alunos\/[^/]+$/.test(pathname)) return `Ficha do aluno · ${base}`;
  if (pathname.startsWith('/alunos')) return `Alunos · ${base}`;
  if (pathname === '/turmas/nova') return `Nova turma · ${base}`;
  if (/^\/turmas\/[^/]+\/editar$/.test(pathname)) return `Editar turma · ${base}`;
  if (/^\/turmas\/(?!lista\/)[^/]+$/.test(pathname)) return `Turma · ${base}`;
  if (pathname.startsWith('/turmas')) return `Turmas · ${base}`;
  if (pathname === '/relatorios/personalizado') return `Relatório personalizado · ${base}`;
  if (pathname === '/relatorios/pronto') return `Relatório pronto · ${base}`;
  if (pathname.startsWith('/relatorios')) return `Relatórios · ${base}`;
  return base;
}

export default function App() {
  const { pathname, search } = useLocation();
  const primeira = useRef(true);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = tituloRota(pathname);
    if (primeira.current) { primeira.current = false; return; }
    // Move o foco para o conteúdo principal na troca de rota (exceto quando ?procurar=1 foca a busca).
    if (!new URLSearchParams(search).get('procurar')) {
      requestAnimationFrame(() => document.getElementById('conteudo-principal')?.focus({ preventScroll: true }));
    }
  }, [pathname]);
  return (
    <>
      <BarraSuperior />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/alunos" element={<ListaAlunos />} />
        <Route path="/alunos/matricula" element={<EscolherModalidade />} />
        <Route path="/alunos/matricula/:modalidade" element={<FormularioMatricula />} />
        <Route path="/alunos/:id/concluida" element={<MatriculaConcluida />} />
        <Route path="/alunos/:id/impressao" element={<FichaImpressao />} />
        <Route path="/alunos/:id/modelo" element={<ModeloEmDesenho />} />
        <Route path="/alunos/:id/editar" element={<EditarCadastro />} />
        <Route path="/alunos/:id" element={<FichaAluno />} />
        <Route path="/turmas" element={<TurmasInicio />} />
        <Route path="/turmas/lista/:filtro" element={<ListaTurmas />} />
        <Route path="/turmas/nova" element={<FormTurma />} />
        <Route path="/turmas/:id/editar" element={<FormTurma />} />
        <Route path="/turmas/:id" element={<PaginaTurma />} />
        <Route path="/relatorios" element={<RelatoriosInicio />} />
        <Route path="/relatorios/personalizado" element={<RelatorioPersonalizado />} />
        <Route path="/relatorios/pronto" element={<RelatorioPronto />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <Rodape />
    </>
  );
}
