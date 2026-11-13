import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/contexts/AuthContext';
import { Turma } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { colors, CORES_TURMA } from '../../src/lib/theme';

// Ícones variados usados quando a turma não tem imagem própria cadastrada
// (cicla pelo índice, igual as cores, pra dar mais diversidade visual).
const ICONES_TURMA: (keyof typeof Ionicons.glyphMap)[] = ['school', 'book', 'library', 'easel', 'flask'];

interface TurmaComContagem extends Turma {
  ocorrenciasRecentes: number;
}

export default function TurmasScreen() {
  const { profile } = useAuth();
  const [turmas, setTurmas] = useState<TurmaComContagem[]>([]);

  useEffect(() => {
    async function carregarTurmas() {
      // Graças ao RLS, esta query só retorna as turmas em que o
      // professor autenticado está vinculado.
      const { data, error } = await supabase.from('turmas').select('*').order('nome');
      if (error || !data) return;

      // Conta ocorrências dos últimos 7 dias por turma, pra mostrar
      // o selo "N ocorrências recentes" em cada card.
      const comContagem = await Promise.all(
        (data as Turma[]).map(async (turma) => {
          const seteDiasAtras = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
          const { count } = await supabase
            .from('ocorrencias')
            .select('id', { count: 'exact', head: true })
            .eq('turma_id', turma.id)
            .gte('created_at', seteDiasAtras);
          return { ...turma, ocorrenciasRecentes: count ?? 0 };
        })
      );
      setTurmas(comContagem);
    }
    carregarTurmas();
  }, []);

  return (
    <Screen bg={colors.bgDark}>
      <TopBar title="Zelo" variant="dark" />
      <View style={styles.container}>
        <Text style={styles.header}>Minhas Turmas</Text>

        <FlatList
          data={turmas}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item, index }) => {
            const cor = CORES_TURMA[index % CORES_TURMA.length];
            const icone = ICONES_TURMA[index % ICONES_TURMA.length];
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: cor }]}
                onPress={() =>
                  router.push({
                    pathname: '/professor/turma-detalhes',
                    params: { turmaId: item.id, turmaNome: item.nome },
                  })
                }
              >
                {item.imagem_url && <Image source={{ uri: item.imagem_url }} style={styles.imagemTopo} />}
                <View style={styles.cardConteudo}>
                  <View style={styles.cardTop}>
                    <View style={styles.iconeCirculo}>
                      <Ionicons name={icone} size={20} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{item.nome}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#fff" />
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeTexto}>{item.ocorrenciasRecentes} Ocorrências Recentes</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={<Text style={styles.empty}>Nenhuma turma vinculada.</Text>}
        />
      </View>

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/professor/registro')}>
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.fabTexto}>Nova Ocorrência</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.relatorio} onPress={() => router.push('/relatorios')}><Ionicons name="document-text-outline" size={18} color={colors.primary} /><Text style={styles.relatorioTexto}>Relatórios em PDF</Text></TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 16 },
  card: { borderRadius: 14, marginBottom: 12, overflow: 'hidden' },
  imagemTopo: { width: '100%', height: 100 },
  cardConteudo: { padding: 16 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconeCirculo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  badge: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  badgeTexto: { color: '#fff', fontSize: 12, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  fab: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fabTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  relatorio: { position: 'absolute', bottom: 78, left: 16, right: 16, paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  relatorioTexto: { color: colors.primary, fontWeight: '600', fontSize: 13 },
});
