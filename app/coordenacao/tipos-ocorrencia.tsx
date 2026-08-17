import { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { avisar, confirmar } from '../../src/lib/alert';
import { TopBar } from '../../src/components/TopBar';
import { TipoOcorrencia } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';
import { colors } from '../../src/lib/theme';

const GRAVIDADES = [
  { valor: 1, label: 'Leve' },
  { valor: 2, label: 'Média' },
  { valor: 3, label: 'Grave' },
];

export default function TiposOcorrenciaScreen() {
  const [tipos, setTipos] = useState<TipoOcorrencia[]>([]);
  const [nome, setNome] = useState('');
  const [gravidade, setGravidade] = useState(1);
  const [notificaImediata, setNotificaImediata] = useState(false);
  // Quando não é null, o formulário está em modo edição desse tipo
  // (em vez de criar um novo).
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    const { data, error } = await supabase.from('tipos_ocorrencia').select('*').order('gravidade');
    if (!error && data) setTipos(data as TipoOcorrencia[]);
  }

  useEffect(() => {
    carregar();
  }, []);

  function limparFormulario() {
    setNome('');
    setGravidade(1);
    setNotificaImediata(false);
    setEditandoId(null);
  }

  function iniciarEdicao(tipo: TipoOcorrencia) {
    setEditandoId(tipo.id);
    setNome(tipo.nome);
    setGravidade(tipo.gravidade);
    setNotificaImediata(tipo.notificacao_imediata);
  }

  async function salvar() {
    if (!nome.trim()) {
      avisar('Informe o nome do tipo de ocorrência');
      return;
    }
    setEnviando(true);

    if (editandoId) {
      const { error } = await supabase
        .from('tipos_ocorrencia')
        .update({ nome: nome.trim(), gravidade, notificacao_imediata: notificaImediata })
        .eq('id', editandoId);
      setEnviando(false);
      if (error) {
        avisar('Erro ao salvar alterações', error.message);
        return;
      }
    } else {
      const { error } = await supabase.from('tipos_ocorrencia').insert({
        nome: nome.trim(),
        gravidade,
        notificacao_imediata: notificaImediata,
      });
      setEnviando(false);
      if (error) {
        avisar('Erro ao criar tipo', error.message);
        return;
      }
    }

    limparFormulario();
    carregar();
  }

  async function excluirTipo(id: string, nomeTipo: string) {
    confirmar(
      'Excluir tipo de ocorrência',
      `Isso não é possível se já existirem ocorrências registradas com "${nomeTipo}". Confirma?`,
      async () => {
        const { error } = await supabase.from('tipos_ocorrencia').delete().eq('id', id);
        if (error) {
          avisar(
            'Erro ao excluir',
            error.message.includes('foreign key')
              ? 'Este tipo já foi usado em ocorrências registradas e não pode ser excluído.'
              : error.message
          );
        } else {
          if (editandoId === id) limparFormulario();
          carregar();
        }
      }
    );
  }

  return (
    <Screen>
      <TopBar title="Tipos de Ocorrência" />
      <View style={styles.container}>
        <View style={styles.form}>
          {editandoId && (
            <View style={styles.editandoAviso}>
              <Text style={styles.editandoTexto}>Editando tipo existente</Text>
              <Text style={styles.editandoCancelar} onPress={limparFormulario}>
                cancelar
              </Text>
            </View>
          )}

          <TextInput
            style={styles.input}
            placeholder="Nome (ex: Uso indevido de celular)"
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>Gravidade</Text>
          <View style={styles.gravidadeRow}>
            {GRAVIDADES.map((g) => (
              <Text
                key={g.valor}
                onPress={() => setGravidade(g.valor)}
                style={[styles.gravidadeOpcao, gravidade === g.valor && styles.gravidadeSelecionada]}
              >
                {g.label}
              </Text>
            ))}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.label}>Notificar responsável imediatamente</Text>
            <Switch value={notificaImediata} onValueChange={setNotificaImediata} />
          </View>

          <Button
            title={enviando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Adicionar tipo'}
            onPress={salvar}
            disabled={enviando}
          />
        </View>

        <FlatList
          data={tipos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.row, editandoId === item.id && styles.rowEmEdicao]}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => iniciarEdicao(item)}>
                <Text style={styles.rowTitle}>{item.nome}</Text>
                <Text style={styles.rowSubtitle}>
                  {GRAVIDADES.find((g) => g.valor === item.gravidade)?.label}
                  {item.notificacao_imediata ? ' · notifica na hora' : ''}
                </Text>
              </TouchableOpacity>
              <Text style={styles.acao} onPress={() => iniciarEdicao(item)}>
                editar
              </Text>
              <Text style={[styles.acao, styles.excluir]} onPress={() => excluirTipo(item.id, item.nome)}>
                excluir
              </Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum tipo cadastrado.</Text>}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  form: { gap: 8, marginBottom: 20 },
  editandoAviso: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#EAF2FF',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  editandoTexto: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  editandoCancelar: { fontSize: 13, color: colors.textMuted },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  label: { fontSize: 13, color: '#555' },
  gravidadeRow: { flexDirection: 'row', gap: 8 },
  gravidadeOpcao: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    fontSize: 13,
  },
  gravidadeSelecionada: { backgroundColor: '#333', color: '#fff', borderColor: '#333' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: '#f7f7f7',
    borderRadius: 8,
    marginBottom: 8,
  },
  rowEmEdicao: { backgroundColor: '#EAF2FF' },
  rowTitle: { fontSize: 16, fontWeight: '500' },
  rowSubtitle: { color: '#777', fontSize: 13, marginTop: 2 },
  acao: { fontSize: 13, color: colors.primary },
  excluir: { color: '#d32f2f' },
  empty: { textAlign: 'center', color: '#999', marginTop: 20 },
});
