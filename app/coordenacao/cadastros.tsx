import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { colors } from '../../src/lib/theme';

const OPCOES = [
  { label: 'Relatórios de Ocorrências', descricao: 'Gerar PDF por turma ou aluno', icon: 'document-text-outline' as const, href: '/relatorios' as const },
  {
    label: 'Cadastrar Usuário',
    descricao: 'Criar login de professor ou responsável',
    icon: 'person-add-outline' as const,
    href: '/coordenacao/cadastrar-usuario' as const,
  },
  {
    label: 'Tipos de Ocorrência',
    descricao: 'Gravidade e regras de notificação',
    icon: 'pricetags-outline' as const,
    href: '/coordenacao/tipos-ocorrencia' as const,
  },
  {
    label: 'Vínculos',
    descricao: 'Professor ↔ turma e aluno ↔ responsável',
    icon: 'link-outline' as const,
    href: '/coordenacao/vinculos' as const,
  },
];

export default function CadastrosScreen() {
  return (
    <Screen>
      <TopBar title="Cadastros" />
      <View style={styles.container}>
        {OPCOES.map((opcao) => (
          <TouchableOpacity key={opcao.href} style={styles.card} onPress={() => router.push(opcao.href)}>
            <View style={styles.iconeCirculo}>
              <Ionicons name={opcao.icon} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{opcao.label}</Text>
              <Text style={styles.descricao}>{opcao.descricao}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconeCirculo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 15, fontWeight: '600', color: colors.textDark },
  descricao: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
