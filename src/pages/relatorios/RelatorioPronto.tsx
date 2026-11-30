import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { BarraCaminho, Pagina } from '../../components/Layout';
import { Botao } from '../../components/Botao';
import { CaixaAviso } from '../../components/Lista';
import { Icone } from '../../components/Icone';
import { paginasRelatorio } from '../../data/relatorios';
import { baixar, gerarCsv, gerarCsvSecoes, gerarPdf, gerarPdfDocumento, gerarPdfSecoes } from '../../utils/pdf';
import { JanelaConfirmacao, BotoesJanela } from '../../components/Janela';
import { TabelaImpressao } from './comum';

export default function RelatorioPronto() {
  const { s, aviso } = useStore();
  const nav = useNavigate();
  const r = s.relatorio;
  const [previa, setPrevia] = useState(false);
  useEffect(() => { if (!r) nav('/relatorios', { replace: true }); }, [r]);
  if (!r) return null;
  const n = r.documento ? 1 : paginasRelatorio(r);
  const baixarAgora = () => {
    const blob = r.documento
      ? gerarPdfDocumento(r.titulo, r.documento.paragrafos, r.documento.data, r.documento.assina, r.documento.cargo)
      : r.secoes?.length
        ? (r.formato === 'PDF' ? gerarPdfSecoes(r.titulo, r.detalhe, r.secoes) : gerarCsvSecoes(r.secoes))
        : (r.formato === 'PDF' ? gerarPdf(r.titulo, r.detalhe, r.colunas, r.linhas) : gerarCsv(r.colunas, r.linhas));
    baixar(blob, r.arquivo);
    aviso('Relatório baixado');
  };
  return (
    <Pagina fixa className="centro-cartao relatorio-pronto">
      <BarraCaminho voltar={r.de} caminho={[{ nome: 'Relatórios', para: '/relatorios' }, { nome: 'Relatório pronto' }]} />
      <div className="centro-area nao-imprimir">
        <section className="cartao-resultado estreito">
          <span className="selo-ok"><Icone nome="feito" tam={40} largura={2.4} /></span>
          <h1>Seu relatório está pronto</h1>
          <p className="subtitulo-16">{r.detalhe}</p>
          <div className="arquivo-pronto">
            <Icone nome="documento" tam={24} />
            <div><b>{r.arquivo}</b><small>{r.formato} · {r.formato === 'PDF' ? `${n} ${n === 1 ? 'página' : 'páginas'} · pronto para imprimir` : `${r.linhas.length} linhas`}</small></div>
          </div>
          <Botao icone="baixar" largo onClick={baixarAgora}>Baixar relatório</Botao>
          <div className="botoes-2">
            <Botao tipo="secundario" icone="ver" largo onClick={() => setPrevia(true)}>Prévia de impressão</Botao>
            <Botao tipo="secundario" icone="imprimir" largo onClick={() => window.print()}>Imprimir</Botao>
          </div>
          <Botao tipo="discreto" icone="relatorios" largo para="/relatorios">Gerar outro relatório</Botao>
          {r.aviso && <CaixaAviso icone="info" texto={r.aviso} />}
        </section>
      </div>
      <div className="area-relatorio"><TabelaImpressao r={r} /></div>
      {previa && (
        <JanelaConfirmacao titulo="Prévia de impressão" texto="É assim que a folha vai sair na impressora." icone="imprimir" fechar={() => setPrevia(false)} largura={900}>
          <div className="previa-folha"><div className="previa-papel"><TabelaImpressao r={r} /></div></div>
          <BotoesJanela>
            <Botao tipo="secundario" largo icone="voltar" onClick={() => setPrevia(false)}>Voltar</Botao>
            <Botao largo icone="imprimir" onClick={() => { setPrevia(false); setTimeout(() => window.print(), 50); }}>Imprimir</Botao>
          </BotoesJanela>
        </JanelaConfirmacao>
      )}
    </Pagina>
  );
}
