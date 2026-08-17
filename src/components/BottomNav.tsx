import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../lib/theme';

interface NavItem {
  label: string;
  href: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconAtivo: keyof typeof Ionicons.glyphMap;
}

const ITENS: NavItem[] = [
  { label: 'Dashboard', href: '/coordenacao/painel', icon: 'grid-outline', iconAtivo: 'grid' },
  { label: 'Alunos', href: '/coordenacao/alunos', icon: 'people-outline', iconAtivo: 'people' },
  { label: 'Turmas', href: '/coordenacao/turmas', icon: 'school-outline', iconAtivo: 'school' },
  { label: 'Cadastros', href: '/coordenacao/cadastros', icon: 'folder-outline', iconAtivo: 'folder' },
];

export function BottomNav() {
  const { profile } = useAuth();
  const pathname = usePathname();

  if (!profile || profile.role !== 'coordenacao') return null;

  return (
    <View style={styles.container}>
      {ITENS.map((item) => {
        const ativo = pathname === item.href;
        return (
          <TouchableOpacity key={item.href} style={styles.item} onPress={() => router.push(item.href as any)}>
            <Ionicons name={ativo ? item.iconAtivo : item.icon} size={22} color={ativo ? colors.primary : colors.textMuted} />
            <Text style={[styles.label, ativo && styles.labelAtivo]}>{item.label}</Text>
            {ativo && <View style={styles.indicador} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
    paddingTop: 8,
    paddingBottom: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  label: { fontSize: 11, color: colors.textMuted, fontWeight: '500' },
  labelAtivo: { color: colors.primary, fontWeight: '600' },
  indicador: { position: 'absolute', top: -8, width: 28, height: 2, borderRadius: 1, backgroundColor: colors.primary },
});
