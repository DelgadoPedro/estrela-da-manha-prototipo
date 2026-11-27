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
