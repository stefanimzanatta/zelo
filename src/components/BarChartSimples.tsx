import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../lib/theme';

interface Barra {
  label: string;
  valor: number;
  cor: string;
}

export function BarChartSimples({ dados }: { dados: Barra[] }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));

  return (
    <View style={styles.container}>
      {dados.map((d) => (
        <View key={d.label} style={styles.coluna}>
          <Text style={styles.valor}>{d.valor}</Text>
          <View style={styles.trilho}>
            <View style={[styles.barra, { height: `${Math.max(6, (d.valor / max) * 100)}%`, backgroundColor: d.cor }]} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {d.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', height: 140, gap: 12, paddingHorizontal: 4 },
  coluna: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  valor: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  trilho: { width: '100%', height: 90, justifyContent: 'flex-end' },
  barra: { width: '100%', borderRadius: 6 },
  label: { fontSize: 10, color: colors.textMuted, marginTop: 6, textAlign: 'center' },
});
