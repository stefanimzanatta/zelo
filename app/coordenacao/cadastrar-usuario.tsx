import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { avisar } from '../../src/lib/alert';
import { Screen } from '../../src/components/Screen';
import { TopBar } from '../../src/components/TopBar';
import { colors } from '../../src/lib/theme';

type Papel = 'professor' | 'responsavel';

function gerarSenhaProvisoria(): string {
  // Senha fácil de ditar por telefone: 3 letras + 3 números.
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const numeros = '23456789';
  let senha = '';
  for (let i = 0; i < 3; i++) senha += letras[Math.floor(Math.random() * letras.length)];
  for (let i = 0; i < 3; i++) senha += numeros[Math.floor(Math.random() * numeros.length)];
  return senha;
}

export default function CadastrarUsuarioScreen() {
  const [papel, setPapel] = useState<Papel>('professor');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState(gerarSenhaProvisoria());
  const [enviando, setEnviando] = useState(false);
  const [criado, setCriado] = useState<{ nome: string; email: string; senha: string } | null>(null);

  async function cadastrar() {
    if (!nome.trim() || !email.trim() || !senha.trim()) {
      avisar('Preencha nome, e-mail e senha');
      return;
    }
    setEnviando(true);

    const { data: sessao } = await supabase.auth.getSession();
    const token = sessao.session?.access_token;

    const resposta = await fetch(
      `${(supabase as any).supabaseUrl}/functions/v1/criar-usuario`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome: nome.trim(), email: email.trim(), senha: senha.trim(), role: papel }),
      }
    );

    const resultado = await resposta.json();
    setEnviando(false);

    if (!resposta.ok) {
      avisar('Erro ao cadastrar', resultado.error ?? 'Tente novamente');
      return;
    }

    setCriado({ nome: nome.trim(), email: email.trim(), senha: senha.trim() });
    setNome('');
    setEmail('');
    setSenha(gerarSenhaProvisoria());
  }

  if (criado) {
    return (
      <Screen>
        <TopBar title="Usuário Criado" onBack={() => router.back()} />
        <View style={styles.container}>
          <View style={styles.sucessoCard}>
            <Text style={styles.sucessoTitulo}>Conta criada com sucesso</Text>
            <Text style={styles.sucessoTexto}>
              Repasse esses dados para {criado.nome} entrar no Zelo. A senha é provisória — recomende trocar no
              primeiro acesso.
            </Text>
            <View style={styles.credencial}>
              <Text style={styles.credencialLabel}>E-mail</Text>
              <Text style={styles.credencialValor}>{criado.email}</Text>
            </View>
            <View style={styles.credencial}>
              <Text style={styles.credencialLabel}>Senha provisória</Text>
              <Text style={styles.credencialValor}>{criado.senha}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.botao} onPress={() => setCriado(null)}>
            <Text style={styles.botaoTexto}>Cadastrar outro usuário</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoSecundario} onPress={() => router.replace('/coordenacao/cadastros')}>
            <Text style={styles.botaoSecundarioTexto}>Voltar aos cadastros</Text>
          </TouchableOpacity>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title="Cadastrar Usuário" onBack={() => router.back()} />
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.label}>Tipo de conta</Text>
        <View style={styles.papelRow}>
          <TouchableOpacity
            style={[styles.papelOpcao, papel === 'professor' && styles.papelSelecionado]}
            onPress={() => setPapel('professor')}
          >
            <Text style={[styles.papelTexto, papel === 'professor' && styles.papelTextoSelecionado]}>Professor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.papelOpcao, papel === 'responsavel' && styles.papelSelecionado]}
            onPress={() => setPapel('responsavel')}
          >
            <Text style={[styles.papelTexto, papel === 'responsavel' && styles.papelTextoSelecionado]}>
              Responsável
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Nome completo</Text>
        <TextInput style={styles.input} placeholder="Nome completo" value={nome} onChangeText={setNome} />

        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          placeholder="email@exemplo.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Senha provisória</Text>
        <Text style={styles.hint}>Gerada automaticamente — pode editar se preferir definir uma senha própria.</Text>
        <TextInput style={styles.input} value={senha} onChangeText={setSenha} />

        <TouchableOpacity style={[styles.botao, enviando && { opacity: 0.6 }]} onPress={cadastrar} disabled={enviando}>
          <Text style={styles.botaoTexto}>{enviando ? 'Cadastrando...' : 'Cadastrar'}</Text>
        </TouchableOpacity>

        {papel === 'responsavel' && (
          <Text style={styles.avisoVinculo}>
            Depois de criar, vá em Cadastros → Vínculos para associar este responsável ao(s) aluno(s) dele.
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textDark, marginTop: 16, marginBottom: 6 },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, fontSize: 15 },
  papelRow: { flexDirection: 'row', gap: 8 },
  papelOpcao: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  papelSelecionado: { backgroundColor: colors.primary, borderColor: colors.primary },
  papelTexto: { fontSize: 14, fontWeight: '600', color: colors.textDark },
  papelTextoSelecionado: { color: '#fff' },
  botao: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  botaoTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  botaoSecundario: { paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  botaoSecundarioTexto: { color: colors.textMuted, fontSize: 14 },
  avisoVinculo: { fontSize: 12, color: colors.textMuted, marginTop: 12, textAlign: 'center' },
  sucessoCard: {
    backgroundColor: '#E6F7EC',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  sucessoTitulo: { fontSize: 16, fontWeight: '700', color: colors.success },
  sucessoTexto: { fontSize: 13, color: colors.textDark, marginTop: 6, marginBottom: 12 },
  credencial: { marginTop: 8 },
  credencialLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  credencialValor: { fontSize: 15, color: colors.textDark, fontWeight: '600', marginTop: 2 },
});
