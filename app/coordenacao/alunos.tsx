import { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { avisar, confirmar } from '../../src/lib/alert';
import { TopBar } from '../../src/components/TopBar';
import { Aluno, Turma } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';
import { AlunoAvatar } from '../../src/components/AlunoAvatar';
import { colors } from '../../src/lib/theme';

export default function AlunosCoordenacaoScreen() {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  // Turma selecionada para VISUALIZAR a lista — começa vazia de
  // propósito, pra não mostrar todos os alunos de todas as turmas
  // misturados.
  const [turmaFiltroId, setTurmaFiltroId] = useState('');

  const [nome, setNome] = useState('');
  const [turmaCadastroId, setTurmaCadastroId] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function carregarTurmas() {
    const { data } = await supabase.from('turmas').select('*').order('nome');
    if (data) {
      setTurmas(data as Turma[]);
      if (!turmaCadastroId && data.length > 0) setTurmaCadastroId(data[0].id);
    }
  }

  async function carregarAlunosDaTurma(turmaId: string) {
    if (!turmaId) {
      setAlunos([]);
      return;
    }
    const { data } = await supabase.from('alunos').select('*').eq('turma_id', turmaId).order('nome');
    if (data) setAlunos(data as Aluno[]);
  }

  useEffect(() => {
    carregarTurmas();
  }, []);

  useEffect(() => {
    carregarAlunosDaTurma(turmaFiltroId);
  }, [turmaFiltroId]);

  async function escolherFoto() {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      avisar('Precisamos de acesso às fotos para continuar');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!resultado.canceled) {
      setFotoUri(resultado.assets[0].uri);
    }
  }

  async function enviarFotoSeExistir(alunoId: string): Promise<string | null> {
    if (!fotoUri) return null;
    const resposta = await fetch(fotoUri);
    const bytes = await resposta.arrayBuffer();
    const caminho = `${alunoId}.jpg`;

    const { error } = await supabase.storage
      .from('fotos-alunos')
      .upload(caminho, bytes, { contentType: 'image/jpeg', upsert: true });

    if (error) {
      avisar('Foto não pôde ser enviada', error.message);
      return null;
    }
    const { data } = supabase.storage.from('fotos-alunos').getPublicUrl(caminho);
    return data.publicUrl;
  }

  async function criarAluno() {
    if (!nome.trim() || !turmaCadastroId) {
      avisar('Informe o nome e selecione a turma');
      return;
    }
    setEnviando(true);

    const { data: novoAluno, error } = await supabase
      .from('alunos')
      .insert({ nome: nome.trim(), turma_id: turmaCadastroId })
      .select()
      .single();

    if (error || !novoAluno) {
      setEnviando(false);
      avisar('Erro ao cadastrar aluno', error?.message);
      return;
    }

    const fotoUrl = await enviarFotoSeExistir(novoAluno.id);
    if (fotoUrl) {
      await supabase.from('alunos').update({ foto_url: fotoUrl }).eq('id', novoAluno.id);
    }

    setEnviando(false);
    setNome('');
    setFotoUri(null);

    // Se a turma cadastrada é a mesma que está sendo visualizada,
    // atualiza a lista na hora.
    if (turmaCadastroId === turmaFiltroId) carregarAlunosDaTurma(turmaFiltroId);
  }

  async function excluirAluno(id: string, nomeAluno: string) {
    confirmar('Excluir aluno', `Isso também remove ocorrências e vínculos de ${nomeAluno}. Confirma?`, async () => {
      const { error } = await supabase.from('alunos').delete().eq('id', id);
      if (error) avisar('Erro ao excluir', error.message);
      else carregarAlunosDaTurma(turmaFiltroId);
    });
  }

  return (
    <Screen>
      <TopBar title="Alunos" />
      <View style={styles.container}>
        <View style={styles.form}>
          <TouchableOpacity style={styles.fotoBox} onPress={escolherFoto}>
            {fotoUri ? (
              <Image source={{ uri: fotoUri }} style={styles.fotoPreview} />
            ) : (
              <View style={styles.fotoPlaceholder}>
                <Ionicons name="camera-outline" size={22} color={colors.textMuted} />
                <Text style={styles.fotoTexto}>Adicionar foto</Text>
              </View>
            )}
          </TouchableOpacity>

          <TextInput style={styles.input} placeholder="Nome do aluno" value={nome} onChangeText={setNome} />
          <Text style={styles.label}>Turma do novo aluno</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={turmaCadastroId} onValueChange={setTurmaCadastroId}>
              {turmas.map((t) => (
                <Picker.Item key={t.id} label={`${t.nome} (${t.ano_letivo})`} value={t.id} />
              ))}
            </Picker>
          </View>
          <Button title={enviando ? 'Cadastrando...' : 'Cadastrar aluno'} onPress={criarAluno} disabled={enviando} />
        </View>

        <Text style={styles.label}>Ver alunos da turma</Text>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={turmaFiltroId} onValueChange={setTurmaFiltroId}>
            <Picker.Item label="Selecione uma turma..." value="" />
            {turmas.map((t) => (
              <Picker.Item key={t.id} label={`${t.nome} (${t.ano_letivo})`} value={t.id} />
            ))}
          </Picker>
        </View>

        <FlatList
          data={alunos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: 12 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <AlunoAvatar nome={item.nome} id={item.id} fotoUrl={item.foto_url} tamanho={36} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.nome}</Text>
              </View>
              <Text style={styles.excluir} onPress={() => excluirAluno(item.id, item.nome)}>
                excluir
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {turmaFiltroId ? 'Nenhum aluno cadastrado nessa turma.' : 'Selecione uma turma para ver os alunos.'}
            </Text>
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  form: { gap: 8, marginBottom: 20 },
  fotoBox: { alignSelf: 'center', marginBottom: 4 },
  fotoPreview: { width: 72, height: 72, borderRadius: 36 },
  fotoPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fotoTexto: { fontSize: 9, color: colors.textMuted, marginTop: 2 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  label: { fontSize: 13, color: '#555', marginTop: 4 },
  pickerWrapper: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: '#f7f7f7', borderRadius: 8, marginBottom: 8 },
  rowTitle: { fontSize: 16, fontWeight: '500' },
  excluir: { color: '#d32f2f', fontSize: 13 },
  empty: { textAlign: 'center', color: '#999', marginTop: 20 },
});
