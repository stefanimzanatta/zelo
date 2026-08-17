import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../lib/theme';

interface Props {
  label: string;
  valor: number | string;
  icone: keyof typeof Ionicons.glyphMap;
  cor: string;
}

export function StatCard({ label, valor, icone, cor }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.label}>{label}</Text>
        <Ionicons name={icone} size={16} color={cor} />
      </View>
      <Text style={[styles.valor, { color: cor }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 12, color: colors.textMuted, fontWeight: '500', flexShrink: 1 },
  valor: { fontSize: 26, fontWeight: '700' },
});
