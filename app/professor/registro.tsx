import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { avisar } from '../../src/lib/alert';
import { useAuth } from '../../src/contexts/AuthContext';
import { Aluno, TipoOcorrencia } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { TipoPill } from '../../src/components/TipoPill';
import { AlunoAvatar } from '../../src/components/AlunoAvatar';
import { colors, corTipo } from '../../src/lib/theme';

export default function RegistroScreen() {
  const { turmaId, ocorrenciaId } = useLocalSearchParams<{ turmaId?: string; ocorrenciaId?: string }>();
  const { profile } = useAuth();
  const modoEdicao = !!ocorrenciaId;

  const [busca, setBusca] = useState('');
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [tipos, setTipos] = useState<TipoOcorrencia[]>([]);
  const [alunoSelecionado, setAlunoSelecionado] = useState<Aluno | null>(null);
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoOcorrencia | null>(null);
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [carregandoEdicao, setCarregandoEdicao] = useState(modoEdicao);

  function voltar() {
    router.canGoBack() ? router.back() : router.replace('/professor/turmas');
  }

  useEffect(() => {
    async function carregar() {
      const { data: tiposData } = await supabase.from('tipos_ocorrencia').select('*').order('gravidade');
      if (tiposData) setTipos(tiposData as TipoOcorrencia[]);

      // Se veio de um card de turma específica, lista só os alunos dela.
      // Se veio do botão "Nova Ocorrência" (sem turmaId), lista os alunos
      // de todas as turmas que este professor leciona.
      if (turmaId) {
        const { data } = await supabase.from('alunos').select('*').eq('turma_id', turmaId).order('nome');
        if (data) setAlunos(data as Aluno[]);
      } else {
        const { data: vinculos } = await supabase.from('professor_turma').select('turma_id').eq('professor_id', profile?.id);
        const turmaIds = (vinculos ?? []).map((v: any) => v.turma_id);
        if (turmaIds.length > 0) {
          const { data } = await supabase.from('alunos').select('*').in('turma_id', turmaIds).order('nome');
          if (data) setAlunos(data as Aluno[]);
        }
      }

      // Modo edição: carrega a ocorrência existente e pré-preenche o formulário.
      if (ocorrenciaId) {
        const { data: ocorrencia, error } = await supabase
          .from('ocorrencias')
          .select('*, alunos(*)')
          .eq('id', ocorrenciaId)
          .single();

        if (error || !ocorrencia) {
          avisar('Não foi possível carregar a ocorrência', error?.message);
        } else {
          setAlunoSelecionado(ocorrencia.alunos as Aluno);
          setObservacao(ocorrencia.observacao ?? '');
          if (tiposData) {
            const tipo = (tiposData as TipoOcorrencia[]).find((t) => t.id === ocorrencia.tipo_id);
            if (tipo) setTipoSelecionado(tipo);
          }
        }
        setCarregandoEdicao(false);
      }
    }
    carregar();
  }, [turmaId, ocorrenciaId, profile?.id]);

  const alunosFiltrados = alunos.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()));

  async function salvar() {
    if (!alunoSelecionado || !tipoSelecionado) {
      avisar('Selecione o aluno e o tipo de ocorrência');
      return;
    }
    setEnviando(true);

    if (modoEdicao) {
      const { error } = await supabase
        .from('ocorrencias')
        .update({ tipo_id: tipoSelecionado.id, observacao: observacao.trim() || null })
        .eq('id', ocorrenciaId);
      setEnviando(false);
      if (error) {
        avisar('Erro ao salvar alterações', error.message);
        return;
      }
      avisar('Alterações salvas');
      voltar();
      return;
    }

    // O insert só é aceito pelo banco se professor_leciona_turma(turma_id)
    // for verdadeiro (regra vive na policy de RLS, não só aqui).
    const { error } = await supabase.from('ocorrencias').insert({
      aluno_id: alunoSelecionado.id,
      professor_id: profile?.id,
      turma_id: alunoSelecionado.turma_id,
      tipo_id: tipoSelecionado.id,
      observacao: observacao.trim() || null,
    });
    setEnviando(false);

    if (error) {
      avisar('Erro ao registrar', error.message);
    } else {
      avisar('Registrado', `Ocorrência "${tipoSelecionado.nome}" registrada para ${alunoSelecionado.nome}.`);
      voltar();
    }
  }

  if (carregandoEdicao) {
    return (
      <Screen>
        <TopBar title="Editar Ocorrência" onBack={voltar} />
        <Text style={styles.carregando}>Carregando...</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title={modoEdicao ? 'Editar Ocorrência' : 'Registro de Ocorrência'} onBack={voltar} />
      <FlatList
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 40 }}
        data={[]}
        renderItem={() => null}
        ListHeaderComponent={
          <View>
            <Text style={styles.passo}>Passo 1: Selecionar Aluno</Text>
            {modoEdicao ? (
              <View style={[styles.alunoRow, styles.alunoRowSelecionado, { marginTop: 8 }]}>
                <AlunoAvatar
                  nome={alunoSelecionado?.nome ?? ''}
                  id={alunoSelecionado?.id ?? ''}
                  fotoUrl={alunoSelecionado?.foto_url}
                  tamanho={32}
                />
                <Text style={styles.alunoNome}>{alunoSelecionado?.nome}</Text>
              </View>
            ) : (
              <>
                <View style={styles.buscaBox}>
                  <Ionicons name="search" size={16} color={colors.textMuted} />
                  <TextInput
                    style={styles.buscaInput}
                    placeholder="Buscar aluno..."
                    value={busca}
                    onChangeText={setBusca}
                  />
                </View>

                <View style={styles.listaAlunos}>
                  {alunosFiltrados.map((aluno) => {
                    const selecionado = alunoSelecionado?.id === aluno.id;
                    return (
                      <TouchableOpacity
                        key={aluno.id}
                        style={[styles.alunoRow, selecionado && styles.alunoRowSelecionado]}
                        onPress={() => setAlunoSelecionado(aluno)}
                      >
                        <AlunoAvatar nome={aluno.nome} id={aluno.id} fotoUrl={aluno.foto_url} tamanho={32} />
                        <Text style={styles.alunoNome}>{aluno.nome}</Text>
                        {selecionado && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                  {alunosFiltrados.length === 0 && <Text style={styles.empty}>Nenhum aluno encontrado.</Text>}
                </View>
              </>
            )}

            <Text style={styles.passo}>Passo 2: Tipo de Ocorrência</Text>
            <View style={styles.pillsWrap}>
              {tipos.map((tipo) => (
                <TipoPill
                  key={tipo.id}
                  label={tipo.nome}
                  cor={corTipo(tipo.nome, tipo.gravidade)}
                  selecionado={tipoSelecionado?.id === tipo.id}
                  onPress={() => setTipoSelecionado(tipo)}
                />
              ))}
            </View>

            <Text style={styles.passo}>Observação</Text>
            <TextInput
              style={styles.observacaoInput}
              placeholder="Observação (opcional)"
              value={observacao}
              onChangeText={setObservacao}
              multiline
            />

            <TouchableOpacity
              style={[styles.botaoRegistrar, enviando && { opacity: 0.6 }]}
              onPress={salvar}
              disabled={enviando}
            >
              <Text style={styles.botaoRegistrarTexto}>
                {enviando ? 'Salvando...' : modoEdicao ? 'Salvar Alterações' : 'Registrar Ocorrência'}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  carregando: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  passo: { fontSize: 14, fontWeight: '700', color: colors.textDark, marginTop: 20, marginBottom: 10 },
  buscaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  buscaInput: { flex: 1, fontSize: 14 },
  listaAlunos: { marginTop: 12 },
  alunoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  alunoRowSelecionado: { backgroundColor: '#EAF2FF' },
  alunoNome: { flex: 1, fontSize: 15 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 12 },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  observacaoInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 70,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  botaoRegistrar: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  botaoRegistrarTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
