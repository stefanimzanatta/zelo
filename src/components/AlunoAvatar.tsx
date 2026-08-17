import { View, Text, Image, StyleSheet } from 'react-native';

// Paleta variada — cada aluno "cai" numa cor de forma consistente
// (baseada no próprio id), como nos avatares genéricos de apps prontos.
const PALETA = ['#9B51E0', '#27AE60', '#2F80ED', '#F2994A', '#EB5757', '#F2C94C', '#56CCF2', '#BB6BD9'];

function corPorId(id: string): string {
  let soma = 0;
  for (let i = 0; i < id.length; i++) soma += id.charCodeAt(i);
  return PALETA[soma % PALETA.length];
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

interface Props {
  nome: string;
  id: string;
  fotoUrl?: string | null;
  tamanho?: number;
}

export function AlunoAvatar({ nome, id, fotoUrl, tamanho = 36 }: Props) {
  const estiloBase = {
    width: tamanho,
    height: tamanho,
    borderRadius: tamanho / 2,
  };

  if (fotoUrl) {
    return <Image source={{ uri: fotoUrl }} style={estiloBase} />;
  }

  return (
    <View style={[styles.circulo, estiloBase, { backgroundColor: corPorId(id) }]}>
      <Text style={[styles.texto, { fontSize: tamanho * 0.4 }]}>{iniciais(nome)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: { alignItems: 'center', justifyContent: 'center' },
  texto: { color: '#fff', fontWeight: '700' },
});
