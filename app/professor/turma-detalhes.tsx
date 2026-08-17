import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { avisar, confirmar } from '../../src/lib/alert';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { AlunoAvatar } from '../../src/components/AlunoAvatar';
import { BarChartSimples } from '../../src/components/BarChartSimples';
import { colors, corTipo } from '../../src/lib/theme';

interface OcorrenciaComDetalhes {
  id: string;
  created_at: string;
  observacao: string | null;
  alunos: { id: string; nome: string; foto_url: string | null } | null;
  tipos_ocorrencia: { nome: string; gravidade: number } | null;
}

export default function TurmaDetalhesScreen() {
  const { turmaId, turmaNome } = useLocalSearchParams<{ turmaId: string; turmaNome: string }>();
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaComDetalhes[]>([]);
  const [distribuicaoTipos, setDistribuicaoTipos] = useState<{ label: string; valor: number; cor: string }[]>([]);

  async function carregar() {
    const { data, error } = await supabase
      .from('ocorrencias')
      .select('id, created_at, observacao, alunos(id, nome, foto_url), tipos_ocorrencia(nome, gravidade)')
      .eq('turma_id', turmaId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      avisar('Erro ao carregar ocorrências', error.message);
      return;
    }
    if (!data) return;
    const lista = data as unknown as OcorrenciaComDetalhes[];
    setOcorrencias(lista);

    const contagem: Record<string, { valor: number; cor: string }> = {};
    lista.forEach((o) => {
      const nome = o.tipos_ocorrencia?.nome ?? 'Outro';
      const cor = corTipo(nome, o.tipos_ocorrencia?.gravidade ?? 1);
      if (!contagem[nome]) contagem[nome] = { valor: 0, cor };
      contagem[nome].valor += 1;
    });
    setDistribuicaoTipos(Object.entries(contagem).map(([label, v]) => ({ label, ...v })));
  }

  useEffect(() => {
    carregar();
  }, [turmaId]);

  async function excluirOcorrencia(id: string) {
    confirmar('Excluir ocorrência', 'Essa ação não pode ser desfeita. Confirma?', async () => {
      const { error } = await supabase.from('ocorrencias').delete().eq('id', id);
      if (error) avisar('Erro ao excluir', error.message);
      else carregar();
    });
  }

  return (
    <Screen>
      <TopBar
        title={turmaNome ?? 'Turma'}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/professor/turmas'))}
      />
      <FlatList
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 100 }}
        data={ocorrencias}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View>
            <Text style={styles.subheader}>Distribuição por tipo</Text>
            {distribuicaoTipos.length > 0 ? (
              <BarChartSimples dados={distribuicaoTipos} />
            ) : (
              <Text style={styles.empty}>Nenhuma ocorrência registrada ainda.</Text>
            )}
            <Text style={styles.subheader}>Ocorrências recentes</Text>
          </View>
        }
        renderItem={({ item }) => {
          const cor = corTipo(item.tipos_ocorrencia?.nome ?? '', item.tipos_ocorrencia?.gravidade ?? 1);
          return (
            <View style={styles.card}>
              <View style={styles.cardTopo}>
                <AlunoAvatar
                  nome={item.alunos?.nome ?? ''}
                  id={item.alunos?.id ?? item.id}
                  fotoUrl={item.alunos?.foto_url}
                  tamanho={36}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.alunoNome}>{item.alunos?.nome}</Text>
                  <View style={styles.tipoRow}>
                    <View style={[styles.bolinha, { backgroundColor: cor }]} />
                    <Text style={styles.tipoNome}>{item.tipos_ocorrencia?.nome}</Text>
                  </View>
                  {item.observacao && <Text style={styles.obs}>{item.observacao}</Text>}
                </View>
                <Text style={styles.data}>
                  {new Date(item.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </Text>
              </View>
              <View style={styles.cardAcoes}>
                <Text
                  style={styles.acao}
                  onPress={() =>
                    router.push({ pathname: '/professor/registro', params: { ocorrenciaId: item.id } })
                  }
                >
                  editar
                </Text>
                <Text style={[styles.acao, styles.excluirTexto]} onPress={() => excluirOcorrencia(item.id)}>
                  excluir
                </Text>
              </View>
            </View>
          );
        }}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push({ pathname: '/professor/registro', params: { turmaId, turmaNome } })}
      >
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.fabTexto}>Registrar Ocorrência</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  subheader: { fontSize: 15, fontWeight: '700', color: colors.textDark, marginTop: 20, marginBottom: 12 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 12, marginBottom: 12 },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  cardTopo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardAcoes: { flexDirection: 'row', gap: 16, marginTop: 8, paddingLeft: 46 },
  acao: { fontSize: 12, color: colors.primary },
  excluirTexto: { color: colors.danger },
  alunoNome: { fontSize: 14, fontWeight: '600', color: colors.textDark },
  tipoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  bolinha: { width: 8, height: 8, borderRadius: 4 },
  tipoNome: { fontSize: 12, color: colors.textMuted },
  obs: { fontSize: 12, color: colors.textMuted, marginTop: 4, fontStyle: 'italic' },
  data: { fontSize: 11, color: colors.textMuted },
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
});
