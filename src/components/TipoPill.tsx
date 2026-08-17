import { Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  label: string;
  cor: string;
  selecionado?: boolean;
  onPress: () => void;
}

export function TipoPill({ label, cor, selecionado, onPress }: Props) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.pill,
        { backgroundColor: cor },
        selecionado && styles.selecionado,
      ]}
    >
      <Text style={styles.texto}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  selecionado: {
    borderWidth: 3,
    borderColor: '#1B2430',
  },
  texto: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
