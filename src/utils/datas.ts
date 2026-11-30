export const pad = (n: number) => String(n).padStart(2, '0');
export const formatar = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export const hoje = () => formatar(new Date());
export const horaAgora = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export function lerData(s?: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null;
}
export function dataValida(s?: string) { return lerData(s) !== null; }

export function idade(nascimento?: string): number | null {
  const n = lerData(nascimento);
  if (!n) return null;
  const h = new Date();
  let i = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) i--;
  return i >= 0 ? i : null;
}
export function idadeTexto(nascimento?: string) {
  const i = idade(nascimento);
  return i === null ? '' : `${i} ${i === 1 ? 'ano' : 'anos'}`;
}
export function mascaraData(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
export function mascaraHora(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}
export function mascaraTelefone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  const corte = d.length > 10 ? 7 : 6;
  if (d.length <= corte) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}-${d.slice(corte)}`;
}
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const nomeDia = (s: string) => { const d = lerData(s); return d ? DIAS[d.getDay()] : ''; };
export const nomeDiaMin = (s: string) => nomeDia(s).toLowerCase();
export const siglaDia = (s: string) => nomeDia(s).slice(0, 3);
export const ordemData = (s: string) => lerData(s)?.getTime() ?? 0;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesNome = (i: number) => MESES[i];
/** Interpreta "novembro de 2026" -> { mes: 10, ano: 2026 } (mês 0-indexed). */
export function interpretarMesAno(periodo?: string): { mes: number; ano: number } | null {
  const m = /^([a-zç]+)\s+de\s+(\d{4})$/i.exec((periodo ?? '').trim());
  if (!m) return null;
  const idx = MESES.findIndex(x => x === m[1].toLowerCase());
  return idx >= 0 ? { mes: idx, ano: +m[2] } : null;
}
/** Interpreta "1º semestre de 2026" ou "2º semestre de 2026". */
export function interpretarSemestreAno(periodo?: string): { semestre: 1 | 2; ano: number } | null {
  const m = /^([12])º\s+semestre\s+de\s+(\d{4})$/i.exec((periodo ?? '').trim());
  return m ? { semestre: (+m[1] as 1 | 2), ano: +m[2] } : null;
}
/** Os últimos `n` meses, do atual para trás ("novembro de 2026", "outubro de 2026"…). */
export function ultimosMeses(n = 12) {
  const h = new Date();
  return Array.from({ length: n }, (_, i) => { const d = new Date(h.getFullYear(), h.getMonth() - i, 1); return `${MESES[d.getMonth()]} de ${d.getFullYear()}`; });
}
export function mascaraCPF(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
export function mascaraRG(v: string) {
  const d = v.replace(/[^\dXx]/g, '').toUpperCase().slice(0, 9);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}-${d.slice(8)}`;
}
export const TIPOS_DOCUMENTO = ['CPF', 'RG', 'CNH'] as const;
/** Formata o número conforme o tipo de documento escolhido. */
export function mascaraDocumento(tipo: string, v: string) {
  if (tipo === 'CPF') return mascaraCPF(v);
  if (tipo === 'RG') return mascaraRG(v);
  return v.replace(/\D/g, '').slice(0, 11);
}
/** Separa "CPF 123.456.789-09" em tipo e número. */
export function lerDocumento(s?: string): { tipo: string; numero: string } {
  const m = /^(CPF|RG|CNH)\s+(.*)$/i.exec((s ?? '').trim());
  return m ? { tipo: m[1].toUpperCase(), numero: m[2] } : { tipo: 'CPF', numero: (s ?? '').trim() };
}
export function dataPorExtenso(s: string) {
  const d = lerData(s);
  return d ? `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}` : '';
}
/** "14" vira "14:00" e "9" vira "09:00" ao sair do campo de horário. */
export function completarHora(v: string) {
  const d = v.replace(/\D/g, '');
  if (!d) return '';
  if (d.length <= 2) return `${pad(Math.min(+d, 23))}:00`;
  if (d.length === 3) return `0${d[0]}:${d.slice(1)}`;
  return `${d.slice(0, 2)}:${d.slice(2, 4)}`;
}
export function mascaraCEP(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
}
export const cpfCompleto = (v?: string) => (v ?? '').replace(/\D/g, '').length === 11;

export interface PartesEndereco { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string }
export const enderecoVazio = (): PartesEndereco => ({ cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '' });
/** Monta o texto do endereço a partir dos campos separados. */
export function comporEndereco(p: PartesEndereco) {
  const ruaNum = [p.rua.trim(), p.numero.trim()].filter(Boolean).join(', ');
  const primeira = p.complemento.trim() ? `${ruaNum} (${p.complemento.trim()})` : ruaNum;
  return [primeira, p.bairro.trim(), p.cidade.trim(), p.cep.trim() && `CEP ${p.cep.trim()}`].filter(Boolean).join(', ');
}
/** Separa um endereço antigo ("Rua das Flores, 120, Jardim Paulista") nos campos novos. */
export function separarEndereco(s?: string): PartesEndereco {
  const p = enderecoVazio();
  const partes = (s ?? '').split(',').map(x => x.trim()).filter(Boolean);
  const cep = partes.findIndex(x => /^CEP\s/i.test(x));
  if (cep >= 0) { p.cep = partes[cep].replace(/^CEP\s*/i, ''); partes.splice(cep, 1); }
  p.rua = partes[0] ?? '';
  const comp = /^(.*)\((.*)\)$/.exec(partes[1] ?? '');
  p.numero = comp ? comp[1].trim() : partes[1] ?? '';
  p.complemento = comp ? comp[2].trim() : '';
  p.bairro = partes[2] ?? '';
  p.cidade = partes.slice(3).join(', ');
  return p;
}
