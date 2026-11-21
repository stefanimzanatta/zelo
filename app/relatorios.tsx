import { useEffect, useState } from 'react';
import { Button, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/contexts/AuthContext';
import { avisar } from '../src/lib/alert';
import { Screen } from '../src/components/Screen';
import { TopBar } from '../src/components/TopBar';
import { Aluno, Turma } from '../src/lib/types';
import { colors } from '../src/lib/theme';

type Filtro = 'turma' | 'aluno';
interface OcorrenciaRelatorio { created_at: string; observacao: string | null; disciplina: string | null; alunos: { nome: string } | null; turmas: { nome: string } | null; tipos_ocorrencia: { nome: string; gravidade: number } | null; profiles: { nome: string } | null; }
const escapar = (valor: string) => valor.replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c] ?? c);

export default function RelatoriosScreen() {
  const { profile, loading } = useAuth();
  const params = useLocalSearchParams<{ turmaId?: string; alunoId?: string }>();
  const [filtro, setFiltro] = useState<Filtro>(params.alunoId ? 'aluno' : 'turma');
  const [turmas, setTurmas] = useState<Turma[]>([]); const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [turmaId, setTurmaId] = useState(params.turmaId ?? ''); const [alunoId, setAlunoId] = useState(params.alunoId ?? ''); const [gerando, setGerando] = useState(false);

  useEffect(() => { if (loading || !profile || !['professor', 'coordenacao'].includes(profile.role)) return; async function carregar() { const { data, error } = await supabase.from('turmas').select('id, nome, ano_letivo, imagem_url').order('nome'); if (error) avisar('Erro ao carregar turmas', error.message); else setTurmas((data ?? []) as Turma[]); } carregar(); }, [loading, profile]);
  useEffect(() => { if (!loading && (!profile || !['professor', 'coordenacao'].includes(profile.role))) router.replace('/'); }, [loading, profile]);
  useEffect(() => { async function carregar() { if (!turmaId) { setAlunos([]); return; } const { data, error } = await supabase.from('alunos').select('id, nome, turma_id, foto_url').eq('turma_id', turmaId).order('nome'); if (error) avisar('Erro ao carregar alunos', error.message); else setAlunos((data ?? []) as Aluno[]); } carregar(); }, [turmaId]);

  async function gerarPdf() {
    const id = filtro === 'turma' ? turmaId : alunoId; if (!id) { avisar('Selecione uma turma ou um aluno'); return; } setGerando(true);
    const base = supabase.from('ocorrencias').select('created_at, observacao, disciplina, alunos(nome), turmas(nome), tipos_ocorrencia(nome, gravidade), profiles!ocorrencias_professor_id_fkey(nome)').order('created_at', { ascending: false });
    const { data, error } = filtro === 'turma' ? await base.eq('turma_id', id) : await base.eq('aluno_id', id);
    if (error) { setGerando(false); avisar('Erro ao gerar relatório', error.message); return; }
    const ocorrencias = (data ?? []) as unknown as OcorrenciaRelatorio[]; if (!ocorrencias.length) { setGerando(false); avisar('Sem ocorrências', 'Não existem ocorrências para o filtro selecionado.'); return; }
    const nomeFiltro = filtro === 'turma' ? ocorrencias[0].turmas?.nome : ocorrencias[0].alunos?.nome;
    const linhas = ocorrencias.map((o) => `<tr><td>${new Date(o.created_at).toLocaleDateString('pt-BR')}</td><td>${escapar(o.alunos?.nome ?? '—')}</td><td>${escapar(o.tipos_ocorrencia?.nome ?? '—')}</td><td>${escapar(o.disciplina ?? '—')}</td><td>${escapar(o.profiles?.nome ?? '—')}</td><td>${escapar(o.observacao ?? '—')}</td></tr>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial;color:#172033;padding:28px}h1{color:#246BFD}.meta{color:#65708a;margin-bottom:22px}table{border-collapse:collapse;width:100%;font-size:10px}th{background:#246BFD;color:#fff;text-align:left}th,td{border:1px solid #dbe1eb;padding:7px;vertical-align:top}tr:nth-child(even){background:#f5f7fb}</style></head><body><h1>Relatório de Ocorrências</h1><div class="meta">Filtro: ${escapar(nomeFiltro ?? 'Selecionado')}<br>Gerado em ${new Date().toLocaleString('pt-BR')}<br>Total: ${ocorrencias.length} ocorrência(s)</div><table><thead><tr><th>Data</th><th>Aluno</th><th>Tipo</th><th>Disciplina</th><th>Professor</th><th>Observação</th></tr></thead><tbody>${linhas}</tbody></table></body></html>`;
    try {
      // No web, imprimimos um documento separado para não capturar a tela
      // atual do aplicativo.
      if (Platform.OS === 'web') {
        const janela = window.open('', '_blank', 'width=900,height=700');
        if (!janela) {
          avisar('Não foi possível abrir a impressão', 'Permita pop-ups para gerar o relatório.');
        } else {
          janela.document.open();
          janela.document.write(html);
          janela.document.close();
          await new Promise<void>((resolve) => {
            const imprimir = () => {
              janela.focus();
              janela.print();
              resolve();
            };
            if (janela.document.readyState === 'complete') imprimir();
            else janela.addEventListener('load', imprimir, { once: true });
          });
        }
      } else {
        const arquivo = await Print.printToFileAsync({ html });
        if (!arquivo?.uri) {
          avisar('Não foi possível criar o PDF', 'O dispositivo não retornou o arquivo gerado.');
        } else if (await Sharing.isAvailableAsync()) {
          const nomeArquivo = `relatorio-ocorrencias-${filtro}-${(nomeFiltro ?? 'selecionado')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .toLowerCase()}.pdf`;
          const uriNomeado = FileSystem.cacheDirectory ? `${FileSystem.cacheDirectory}${nomeArquivo}` : arquivo.uri;
          if (uriNomeado !== arquivo.uri) await FileSystem.copyAsync({ from: arquivo.uri, to: uriNomeado });
          await Sharing.shareAsync(uriNomeado, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Compartilhar relatório PDF' });
        } else {
          avisar('PDF gerado', `Arquivo criado em ${arquivo.uri}`);
        }
      }
    } catch (erro) {
      avisar('Erro ao criar PDF', erro instanceof Error ? erro.message : undefined);
    } finally {
      setGerando(false);
    }
  }

  return <Screen><TopBar title="Relatórios" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} /><ScrollView contentContainerStyle={styles.container}><Text style={styles.intro}>Gere um PDF com as ocorrências de uma turma ou de um aluno.</Text><Text style={styles.label}>Tipo de relatório</Text><View style={styles.picker}><Picker selectedValue={filtro} onValueChange={(v: Filtro) => { setFiltro(v); setAlunoId(''); }}><Picker.Item label="Por turma" value="turma" /><Picker.Item label="Por aluno" value="aluno" /></Picker></View><Text style={styles.label}>{filtro === 'turma' ? 'Turma' : 'Turma do aluno'}</Text><View style={styles.picker}><Picker selectedValue={turmaId} onValueChange={(v) => { setTurmaId(v); setAlunoId(''); }}><Picker.Item label="Selecione uma turma..." value="" />{turmas.map((t) => <Picker.Item key={t.id} label={`${t.nome} (${t.ano_letivo})`} value={t.id} />)}</Picker></View>{filtro === 'aluno' && <><Text style={styles.label}>Aluno</Text><View style={styles.picker}><Picker selectedValue={alunoId} onValueChange={setAlunoId}><Picker.Item label="Selecione um aluno..." value="" />{alunos.map((a) => <Picker.Item key={a.id} label={a.nome} value={a.id} />)}</Picker></View></>}<View style={styles.button}><Button title={gerando ? 'Gerando PDF...' : 'Gerar e compartilhar PDF'} onPress={gerarPdf} disabled={gerando} /></View></ScrollView></Screen>;
}
const styles = StyleSheet.create({ container: { padding: 16 }, intro: { color: colors.textMuted, marginBottom: 24, lineHeight: 20 }, label: { color: colors.textDark, fontWeight: '600', marginTop: 14, marginBottom: 6 }, picker: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, overflow: 'hidden' }, button: { marginTop: 28 } });
