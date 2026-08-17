import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/contexts/AuthContext';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { colors, corTipo } from '../../src/lib/theme';

interface OcorrenciaComDetalhes {
  id: string;
  created_at: string;
  observacao: string | null;
  alunos: { nome: string } | null;
  turmas: { nome: string } | null;
  tipos_ocorrencia: { nome: string; gravidade: number } | null;
}

export default function AvisosScreen() {
  const { profile } = useAuth();
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaComDetalhes[]>([]);
  // Lido/Pendente agora vem do banco (ocorrencia_leituras), não de
  // estado local — por isso sobrevive a sair e voltar da tela.
  const [lidos, setLidos] = useState<Set<string>>(new Set());

  async function carregar() {
    // A policy "responsavel ve ocorrencias apenas dos proprios filhos"
    // garante no banco que este select nunca traz dados de outro aluno.
    const [{ data: ocorrenciasData, error }, { data: leiturasData }] = await Promise.all([
      supabase
        .from('ocorrencias')
        .select('id, created_at, observacao, alunos(nome), turmas(nome), tipos_ocorrencia(nome, gravidade)')
        .order('created_at', { ascending: false }),
      supabase.from('ocorrencia_leituras').select('ocorrencia_id').eq('responsavel_id', profile?.id),
    ]);

    if (!error && ocorrenciasData) setOcorrencias(ocorrenciasData as unknown as OcorrenciaComDetalhes[]);
    if (leiturasData) setLidos(new Set(leiturasData.map((l: any) => l.ocorrencia_id)));
  }

  useEffect(() => {
    if (profile?.id) carregar();
  }, [profile?.id]);

  async function marcarComoLido(ocorrenciaId: string) {
    if (lidos.has(ocorrenciaId) || !profile) return;
    setLidos((prev) => new Set(prev).add(ocorrenciaId)); // feedback imediato na tela
    await supabase
      .from('ocorrencia_leituras')
      .upsert({ ocorrencia_id: ocorrenciaId, responsavel_id: profile.id }, { onConflict: 'ocorrencia_id,responsavel_id' });
  }

  const nomeAluno = ocorrencias[0]?.alunos?.nome;
  const nomeTurma = ocorrencias[0]?.turmas?.nome;

  return (
    <Screen>
      <TopBar title="Zelo" showBell />
      <View style={styles.container}>
        <Text style={styles.header}>Feed de Avisos</Text>
        {nomeAluno && (
          <Text style={styles.subheader}>
            {nomeAluno} {nomeTurma ? `- ${nomeTurma}` : ''}
          </Text>
        )}

        <FlatList
          data={ocorrencias}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: 12 }}
          renderItem={({ item }) => {
            const cor = corTipo(item.tipos_ocorrencia?.nome ?? '', item.tipos_ocorrencia?.gravidade ?? 1);
            const lido = lidos.has(item.id);
            return (
              <TouchableOpacity style={styles.card} onPress={() => marcarComoLido(item.id)}>
                <View style={[styles.barraLateral, { backgroundColor: cor }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipo}>{item.tipos_ocorrencia?.nome}</Text>
                  <Text style={styles.data}>
                    {new Date(item.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} ·{' '}
                    {new Date(item.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  {item.observacao && <Text style={styles.obs}>{item.observacao}</Text>}
                </View>
                <View style={[styles.badge, lido ? styles.badgeLido : styles.badgePendente]}>
                  <Text style={[styles.badgeTexto, { color: lido ? colors.success : colors.warning }]}>
                    {lido ? 'Lido' : 'Pendente'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum aviso até o momento.</Text>}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  header: { fontSize: 22, fontWeight: '700', color: colors.textDark, marginTop: 12 },
  subheader: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  barraLateral: { width: 5 },
  tipo: { fontSize: 15, fontWeight: '700', color: colors.textDark, padding: 12, paddingBottom: 0 },
  data: { fontSize: 12, color: colors.textMuted, paddingHorizontal: 12, marginTop: 2 },
  obs: { fontSize: 12, color: colors.textMuted, padding: 12, paddingTop: 6, fontStyle: 'italic' },
  badge: { alignSelf: 'center', marginRight: 12, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12 },
  badgeLido: { backgroundColor: '#E6F7EC' },
  badgePendente: { backgroundColor: '#FDF1E6' },
  badgeTexto: { fontSize: 11, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});
