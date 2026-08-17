import { useState, useEffect } from 'react';
import { View, TextInput, Button, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';

export default function LoginScreen() {
  const { signIn, profile, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  // Assim que o perfil carrega, redireciona para a área correta.
  // Essa é a parte "burra" do redirecionamento — quem decide o que
  // cada papel pode VER de fato é o RLS no banco, não esta tela.
  useEffect(() => {
    if (!loading && profile) {
      if (profile.role === 'professor') router.replace('/professor/turmas');
      else if (profile.role === 'coordenacao') router.replace('/coordenacao/painel');
      else if (profile.role === 'responsavel') router.replace('/responsavel/avisos');
    }
  }, [loading, profile]);

  async function handleLogin() {
    setErro(null);
    const { error } = await signIn(email, senha);
    if (error) setErro(error);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Zelo</Text>
      <Text style={styles.subtitle}>Acompanhamento de ocorrências escolares</Text>

      <TextInput
        style={styles.input}
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Senha"
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
      />

      {erro && <Text style={styles.erro}>{erro}</Text>}

      <Button title="Entrar" onPress={handleLogin} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', color: '#666', marginBottom: 24 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  erro: { color: 'red', textAlign: 'center' },
});
