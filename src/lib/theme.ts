// Paleta central do Zelo — mantém as cores consistentes em todo o app.
export const colors = {
  bgDark: '#1B2430',
  bgDarkHeader: '#141C27',
  bgLight: '#F5F6FA',
  card: '#FFFFFF',
  cardDark: '#242E3D',
  primary: '#2F80ED',
  border: '#E4E7EC',
  borderDark: '#324259',
  textDark: '#1B2430',
  textLight: '#FFFFFF',
  textMuted: '#8A94A6',
  success: '#27AE60',
  warning: '#F2994A',
  danger: '#EB5757',
};

// Cores fixas pros cards de turma (o app cicla essa lista pelo índice).
export const CORES_TURMA = ['#27AE60', '#2F80ED', '#F2994A', '#9B51E0', '#EB5757'];

// Tenta inferir uma cor "temática" a partir do nome do tipo de ocorrência
// (pra bater com o visual do mockup, onde cada tipo tem uma cor própria).
// Cai para uma cor baseada na gravidade se o nome não bater com nada.
export function corTipo(nome: string, gravidade: number): string {
  const n = nome.toLowerCase();
  if (n.includes('celular')) return colors.success;
  if (n.includes('indisciplina')) return '#F2C94C';
  if (n.includes('desrespeito')) return colors.danger;
  if (n.includes('material')) return colors.warning;
  if (n.includes('conflito') || n.includes('agress')) return '#C0392B';
  if (n.includes('atraso') || n.includes('saída') || n.includes('saida')) return colors.textMuted;

  if (gravidade >= 3) return colors.danger;
  if (gravidade === 2) return colors.warning;
  return colors.success;
}
