import { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, Image, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { avisar, confirmar } from '../../src/lib/alert';
import { TopBar } from '../../src/components/TopBar';
import { Turma } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';
import { colors } from '../../src/lib/theme';

export default function TurmasCoordenacaoScreen() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [nome, setNome] = useState('');
  const [anoLetivo, setAnoLetivo] = useState(new Date().getFullYear().toString());
  const [imagemUri, setImagemUri] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    const { data, error } = await supabase.from('turmas').select('*').order('nome');
    if (!error && data) setTurmas(data as Turma[]);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function escolherImagem() {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      avisar('Precisamos de acesso às fotos para continuar');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.6,
    });
    if (!resultado.canceled) {
      setImagemUri(resultado.assets[0].uri);
    }
  }

  // Faz upload da imagem pro Storage e devolve a URL pública, ou null
  // se nenhuma imagem foi selecionada nesse cadastro.
  async function enviarImagemSeExistir(turmaId: string): Promise<string | null> {
    if (!imagemUri) return null;

    const resposta = await fetch(imagemUri);
    const bytes = await resposta.arrayBuffer();
    const caminho = `${turmaId}.jpg`;

    const { error } = await supabase.storage
      .from('fotos-turmas')
      .upload(caminho, bytes, { contentType: 'image/jpeg', upsert: true });

    if (error) {
      avisar('Imagem não pôde ser enviada', error.message);
      return null;
    }

    const { data } = supabase.storage.from('fotos-turmas').getPublicUrl(caminho);
    return data.publicUrl;
  }

  async function criarTurma() {
    if (!nome.trim()) {
      avisar('Informe o nome da turma');
      return;
    }
    setEnviando(true);

    const { data: novaTurma, error } = await supabase
      .from('turmas')
      .insert({ nome: nome.trim(), ano_letivo: parseInt(anoLetivo, 10) })
      .select()
      .single();

    if (error || !novaTurma) {
      setEnviando(false);
      avisar('Erro ao criar turma', error?.message);
      return;
    }

    const imagemUrl = await enviarImagemSeExistir(novaTurma.id);
    if (imagemUrl) {
      await supabase.from('turmas').update({ imagem_url: imagemUrl }).eq('id', novaTurma.id);
    }

    setEnviando(false);
    setNome('');
    setImagemUri(null);
    carregar();
  }

  async function excluirTurma(id: string) {
    confirmar('Excluir turma', 'Isso também remove alunos e vínculos associados. Confirma?', async () => {
      const { error } = await supabase.from('turmas').delete().eq('id', id);
      if (error) avisar('Erro ao excluir', error.message);
      else carregar();
    });
  }

  return (
    <Screen>
      <TopBar title="Turmas" />
      <View style={styles.container}>
        <View style={styles.form}>
          <TouchableOpacity style={styles.imagemBox} onPress={escolherImagem}>
            {imagemUri ? (
              <Image source={{ uri: imagemUri }} style={styles.imagemPreview} />
            ) : (
              <View style={styles.imagemPlaceholder}>
                <Ionicons name="image-outline" size={22} color={colors.textMuted} />
                <Text style={styles.imagemTexto}>Adicionar imagem da turma</Text>
              </View>
            )}
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="Nome da turma (ex: 9º Ano B)"
            value={nome}
            onChangeText={setNome}
          />
          <TextInput
            style={styles.input}
            placeholder="Ano letivo"
            keyboardType="numeric"
            value={anoLetivo}
            onChangeText={setAnoLetivo}
          />
          <Button title={enviando ? 'Criando...' : 'Adicionar turma'} onPress={criarTurma} disabled={enviando} />
        </View>

        <FlatList
          data={turmas}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.row}>
              {item.imagem_url && <Image source={{ uri: item.imagem_url }} style={styles.rowImagem} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.nome}</Text>
                <Text style={styles.rowSubtitle}>{item.ano_letivo}</Text>
              </View>
              <Text style={styles.excluir} onPress={() => excluirTurma(item.id)}>
                excluir
              </Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Nenhuma turma cadastrada.</Text>}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  form: { gap: 8, marginBottom: 20 },
  imagemBox: { marginBottom: 4 },
  imagemPreview: { width: '100%', height: 90, borderRadius: 10 },
  imagemPlaceholder: {
    width: '100%',
    height: 90,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  imagemTexto: { fontSize: 12, color: colors.textMuted },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: '#f7f7f7',
    borderRadius: 8,
    marginBottom: 8,
  },
  rowImagem: { width: 44, height: 44, borderRadius: 8 },
  rowTitle: { fontSize: 16, fontWeight: '500' },
  rowSubtitle: { color: '#777', fontSize: 13 },
  excluir: { color: '#d32f2f', fontSize: 13 },
  empty: { textAlign: 'center', color: '#999', marginTop: 20 },
});
