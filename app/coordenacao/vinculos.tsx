import { useEffect, useState } from 'react';
import { View, Text, Button, TextInput, FlatList, StyleSheet } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { supabase } from '../../src/lib/supabase';
import { avisar } from '../../src/lib/alert';
import { TopBar } from '../../src/components/TopBar';
import { Turma, Aluno, Profile } from '../../src/lib/types';
import { Screen } from '../../src/components/Screen';

interface VinculoProfessorTurma {
  id: string;
  disciplina: string;
  profiles: { nome: string } | null;
  turmas: { nome: string } | null;
}

interface VinculoAlunoResponsavel {
  id: string;
  alunos: { nome: string; turmas: { nome: string } | null } | null;
  profiles: { nome: string } | null;
}

export default function VinculosScreen() {
  const [professores, setProfessores] = useState<Profile[]>([]);
  const [responsaveis, setResponsaveis] = useState<Profile[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);

  const [vinculosPT, setVinculosPT] = useState<VinculoProfessorTurma[]>([]);
  const [vinculosAR, setVinculosAR] = useState<VinculoAlunoResponsavel[]>([]);

  const [professorId, setProfessorId] = useState('');
  const [turmaId, setTurmaId] = useState('');
  const [disciplina, setDisciplina] = useState('');

  const [alunoId, setAlunoId] = useState('');
  const [responsavelId, setResponsavelId] = useState('');
  // Turma escolhida primeiro, pra filtrar o dropdown de alunos —
  // evita uma lista gigante com todos os alunos da escola misturados.
  const [turmaVinculoId, setTurmaVinculoId] = useState('');

  async function carregar() {
    const [
      { data: profs },
      { data: resps },
      { data: turmasData },
      { data: alunosData },
      { data: vpt },
      { data: var_ },
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('role', 'professor').order('nome'),
      supabase.from('profiles').select('*').eq('role', 'responsavel').order('nome'),
      supabase.from('turmas').select('*').order('nome'),
      supabase.from('alunos').select('*').order('nome'),
      supabase.from('professor_turma').select('id, disciplina, profiles(nome), turmas(nome)'),
      supabase.from('aluno_responsavel').select('id, alunos(nome, turmas(nome)), profiles(nome)'),
    ]);

    if (profs) setProfessores(profs as Profile[]);
    if (resps) setResponsaveis(resps as Profile[]);
    if (turmasData) setTurmas(turmasData as Turma[]);
    if (alunosData) setAlunos(alunosData as Aluno[]);
    if (vpt) setVinculosPT(vpt as unknown as VinculoProfessorTurma[]);
    if (var_) setVinculosAR(var_ as unknown as VinculoAlunoResponsavel[]);
  }

  useEffect(() => {
    carregar();
  }, []);

  const alunosDaTurmaSelecionada = alunos.filter((a) => a.turma_id === turmaVinculoId);

  async function vincularProfessor() {
    if (!professorId || !turmaId || !disciplina.trim()) {
      avisar('Preencha professor, turma e disciplina');
      return;
    }
    const { error } = await supabase
      .from('professor_turma')
      .insert({ professor_id: professorId, turma_id: turmaId, disciplina: disciplina.trim() });
    if (error) avisar('Erro ao vincular', error.message);
    else {
      setDisciplina('');
      carregar();
    }
  }

  async function vincularResponsavel() {
    if (!alunoId || !responsavelId) {
      avisar('Selecione o aluno e o responsável');
      return;
    }
    const { error } = await supabase
      .from('aluno_responsavel')
      .insert({ aluno_id: alunoId, responsavel_id: responsavelId });
    if (error) avisar('Erro ao vincular', error.message);
    else carregar();
  }

  return (
    <Screen>
      <TopBar title="Vínculos" />
    <View style={styles.container}>
      <Text style={styles.header}>Professor ↔ Turma</Text>
      <Text style={styles.hint}>
        Só um vínculo aqui permite que o professor registre ocorrências dessa turma — é essa regra que o banco
        confere antes de aceitar qualquer registro.
      </Text>

      <View style={styles.form}>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={professorId} onValueChange={setProfessorId}>
            <Picker.Item label="Selecione o professor" value="" />
            {professores.map((p) => (
              <Picker.Item key={p.id} label={p.nome} value={p.id} />
            ))}
          </Picker>
        </View>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={turmaId} onValueChange={setTurmaId}>
            <Picker.Item label="Selecione a turma" value="" />
            {turmas.map((t) => (
              <Picker.Item key={t.id} label={t.nome} value={t.id} />
            ))}
          </Picker>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Disciplina (ex: Física)"
          value={disciplina}
          onChangeText={setDisciplina}
        />
        <Button title="Vincular" onPress={vincularProfessor} />
      </View>

      <FlatList
        data={vinculosPT}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowTitle}>
              {item.profiles?.nome} → {item.turmas?.nome}
            </Text>
            <Text style={styles.rowSubtitle}>{item.disciplina}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Nenhum vínculo cadastrado.</Text>}
      />

      <Text style={[styles.header, { marginTop: 32 }]}>Aluno ↔ Responsável</Text>
      <Text style={styles.hint}>
        Cadastrado aqui pela coordenação — o responsável nunca se autoassocia a um aluno, por segurança.
      </Text>

      <View style={styles.form}>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={turmaVinculoId}
            onValueChange={(v) => {
              setTurmaVinculoId(v);
              setAlunoId('');
            }}
          >
            <Picker.Item label="Selecione a turma..." value="" />
            {turmas.map((t) => (
              <Picker.Item key={t.id} label={t.nome} value={t.id} />
            ))}
          </Picker>
        </View>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={alunoId} onValueChange={setAlunoId} enabled={!!turmaVinculoId}>
            <Picker.Item label={turmaVinculoId ? 'Selecione o aluno' : 'Selecione a turma primeiro'} value="" />
            {alunosDaTurmaSelecionada.map((a) => (
              <Picker.Item key={a.id} label={a.nome} value={a.id} />
            ))}
          </Picker>
        </View>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={responsavelId} onValueChange={setResponsavelId}>
            <Picker.Item label="Selecione o responsável" value="" />
            {responsaveis.map((r) => (
              <Picker.Item key={r.id} label={r.nome} value={r.id} />
            ))}
          </Picker>
        </View>
        <Button title="Vincular" onPress={vincularResponsavel} />
      </View>

      <FlatList
        data={vinculosAR}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowTitle}>
              {item.alunos?.nome} ↔ {item.profiles?.nome}
            </Text>
            <Text style={styles.rowSubtitle}>{item.alunos?.turmas?.nome}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Nenhum vínculo cadastrado.</Text>}
      />
    </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { fontSize: 20, fontWeight: '600', marginBottom: 4 },
  hint: { fontSize: 12, color: '#888', marginBottom: 16 },
  form: { gap: 8, marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  pickerWrapper: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8 },
  row: { padding: 12, backgroundColor: '#f7f7f7', borderRadius: 8, marginBottom: 8 },
  rowTitle: { fontSize: 15, fontWeight: '500' },
  rowSubtitle: { color: '#777', fontSize: 13, marginTop: 2 },
  empty: { textAlign: 'center', color: '#999', marginTop: 10 },
});
