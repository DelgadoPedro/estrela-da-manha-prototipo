import { Campo } from '../../components/Campo';
import { mascaraCEP } from '../../utils/datas';
import type { PartesEndereco } from '../../utils/datas';

/** Endereço em campos separados (Think Aloud: o campo único não tinha bairro, CEP nem cidade). */
export function CamposEndereco({ valor, onChange, erro, antes, obrigatorio = true }: { valor: PartesEndereco; onChange: (p: PartesEndereco) => void; erro?: string; antes?: string; obrigatorio?: boolean }) {
  const set = (k: keyof PartesEndereco) => (v: string) => onChange({ ...valor, [k]: v });
  return (
    <fieldset className="campos-endereco largura-toda" aria-invalid={erro ? true : undefined}>
      <legend>Endereço{obrigatorio && ' *'}</legend>
      <div className="grade-endereco">
        <Campo rotulo="CEP" valor={valor.cep} onChange={set('cep')} mascara={mascaraCEP} className="end-cep" />
        <Campo rotulo="Rua ou avenida" obrigatorio={obrigatorio} valor={valor.rua} onChange={set('rua')} className="end-rua" />
        <Campo rotulo="Número" obrigatorio={obrigatorio} valor={valor.numero} onChange={set('numero')} placeholder="Ex.: 120 ou s/n" className="end-numero" />
        <Campo rotulo="Complemento" valor={valor.complemento} onChange={set('complemento')} placeholder="Ex.: casa 2" className="end-comp" />
        <Campo rotulo="Bairro" obrigatorio={obrigatorio} valor={valor.bairro} onChange={set('bairro')} className="end-bairro" />
        <Campo rotulo="Cidade" valor={valor.cidade} onChange={set('cidade')} className="end-cidade" />
      </div>
      {erro && <p className="campo-erro">{erro}</p>}
      {!erro && antes !== undefined && <p className="campo-ajuda">Antes: {antes || 'não informado'}</p>}
    </fieldset>
  );
}
