import { Stack } from 'expo-router';
import { AuthProvider } from '../src/contexts/AuthContext';

// headerShown: false em tudo — cada tela desenha sua própria TopBar
// (src/components/TopBar.tsx), então o cabeçalho nativo do Expo Router
// ficaria duplicado se continuasse ligado.
export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="relatorios" />
        <Stack.Screen name="professor/turmas" />
        <Stack.Screen name="professor/turma-detalhes" />
        <Stack.Screen name="professor/registro" />
        <Stack.Screen name="responsavel/avisos" />
        <Stack.Screen name="coordenacao/painel" />
        <Stack.Screen name="coordenacao/turmas" />
        <Stack.Screen name="coordenacao/alunos" />
        <Stack.Screen name="coordenacao/tipos-ocorrencia" />
        <Stack.Screen name="coordenacao/vinculos" />
        <Stack.Screen name="coordenacao/cadastros" />
        <Stack.Screen name="coordenacao/cadastrar-usuario" />
      </Stack>
    </AuthProvider>
  );
}
