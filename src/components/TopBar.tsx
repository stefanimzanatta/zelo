import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../lib/theme';

interface Props {
  title: string;
  variant?: 'dark' | 'light';
  onBack?: () => void;
  showBell?: boolean;
}

export function TopBar({ title, variant = 'light', onBack, showBell = false }: Props) {
  const { signOut } = useAuth();
  const escuro = variant === 'dark';

  async function sair() {
    await signOut();
    router.replace('/login');
  }

  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: escuro ? colors.bgDarkHeader : colors.card }}>
      <View style={[styles.container, escuro ? styles.containerDark : styles.containerLight]}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} hitSlop={10}>
            <Ionicons name="arrow-back" size={22} color={escuro ? colors.textLight : colors.textDark} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 22 }} />
        )}

        <Text style={[styles.title, { color: escuro ? colors.textLight : colors.textDark }]}>{title}</Text>

        <View style={styles.actions}>
          {showBell && (
            <Ionicons
              name="notifications-outline"
              size={20}
              color={escuro ? colors.textLight : colors.textMuted}
              style={{ marginRight: 14 }}
            />
          )}
          <TouchableOpacity onPress={sair} hitSlop={10}>
            <Ionicons name="log-out-outline" size={22} color={escuro ? colors.textLight : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  containerLight: { borderBottomColor: colors.border },
  containerDark: { borderBottomColor: colors.borderDark },
  title: { fontSize: 17, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
