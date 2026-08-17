import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { StatCard } from '../../src/components/StatCard';
import { BarChartSimples } from '../../src/components/BarChartSimples';
import { colors, corTipo } from '../../src/lib/theme';

interface OcorrenciaFeed {
  id: string;
  created_at: string;
  alunos: { nome: string } | null;
  turmas: { nome: string } | null;
  tipos_ocorrencia: { nome: string; gravidade: number } | null;
}

export default function PainelCoordenacaoScreen() {
  const [ocorrenciasHoje, setOcorrenciasHoje] = useState(0);
  const [alunosReincidencia, setAlunosReincidencia] = useState(0);
  const [distribuicaoTipos, setDistribuicaoTipos] = useState<{ label: string; valor: number; cor: string }[]>([]);
  const [feed, setFeed] = useState<OcorrenciaFeed[]>([]);

  useEffect(() => {
    async function carregar() {
      const inicioHoje = new Date();
      inicioHoje.setHours(0, 0, 0, 0);

      const [{ count: hoje }, { data: reincidencia }, { data: recentes }] = await Promise.all([
        supabase
          .from('ocorrencias')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', inicioHoje.toISOString()),
        supabase.from('vw_reincidencia_30_dias').select('aluno_id, total_ocorrencias').gte('total_ocorrencias', 2),
        supabase
          .from('ocorrencias')
          .select('id, created_at, alunos(nome), turmas(nome), tipos_ocorrencia(nome, gravidade)')
          .order('created_at', { ascending: false })
          .limit(10),
      ]);

      setOcorrenciasHoje(hoje ?? 0);
      setAlunosReincidencia(reincidencia?.length ?? 0);

      if (recentes) {
        setFeed(recentes as unknown as OcorrenciaFeed[]);

        // Agrega a distribuição de tipos a partir das ocorrências recentes
        // (client-side, sem precisar de uma função SQL de agregação dedicada).
        const contagem: Record<string, { valor: number; cor: string }> = {};
        (recentes as unknown as OcorrenciaFeed[]).forEach((o) => {
          const nome = o.tipos_ocorrencia?.nome ?? 'Outro';
          const cor = corTipo(nome, o.tipos_ocorrencia?.gravidade ?? 1);
          if (!contagem[nome]) contagem[nome] = { valor: 0, cor };
          contagem[nome].valor += 1;
        });
        setDistribuicaoTipos(Object.entries(contagem).map(([label, v]) => ({ label, ...v })));
      }
    }
    carregar();
  }, []);

  return (
    <Screen>
      <TopBar title="Dashboard" variant="dark" showBell />
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.header}>Visão Geral</Text>

        <View style={styles.statsRow}>
          <StatCard label="Ocorrências Hoje" valor={ocorrenciasHoje} icone="alert-circle" cor={colors.warning} />
          <StatCard label="Alunos com Reincidências" valor={alunosReincidencia} icone="trending-down" cor={colors.danger} />
        </View>

        <Text style={styles.subheader}>Tipos de Ocorrência</Text>
        {distribuicaoTipos.length > 0 ? (
          <BarChartSimples dados={distribuicaoTipos} />
        ) : (
          <Text style={styles.empty}>Sem ocorrências recentes.</Text>
        )}

        <Text style={styles.subheader}>Feed Recente</Text>
        {feed.map((item) => {
          const cor = corTipo(item.tipos_ocorrencia?.nome ?? '', item.tipos_ocorrencia?.gravidade ?? 1);
          return (
            <View key={item.id} style={styles.feedItem}>
              <View style={[styles.feedIcone, { backgroundColor: cor }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.feedTitulo}>{item.tipos_ocorrencia?.nome}</Text>
                <Text style={styles.feedSubtitulo}>
                  {item.alunos?.nome} — {item.turmas?.nome}
                </Text>
              </View>
              <Text style={styles.feedData}>
                {new Date(item.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
              </Text>
            </View>
          );
        })}
        {feed.length === 0 && <Text style={styles.empty}>Nenhuma ocorrência registrada ainda.</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 12 },
  subheader: { fontSize: 15, fontWeight: '700', color: colors.textDark, marginTop: 24, marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 12 },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  feedIcone: { width: 10, height: 10, borderRadius: 5 },
  feedTitulo: { fontSize: 14, fontWeight: '600', color: colors.textDark },
  feedSubtitulo: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  feedData: { fontSize: 12, color: colors.textMuted },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 12 },
});
