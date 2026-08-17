import { Alert, Platform } from 'react-native';

// Alert.alert do React Native não tem implementação visual no navegador
// (React Native Web). No web, cai para window.alert/confirm; em app
// nativo (Android/iOS), usa o Alert.alert normal.
export function avisar(titulo: string, mensagem?: string) {
  if (Platform.OS === 'web') {
    window.alert(mensagem ? `${titulo}\n${mensagem}` : titulo);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

// Versão com confirmação (usada em exclusões). No web usa window.confirm;
// em nativo usa os botões do Alert.alert.
export function confirmar(titulo: string, mensagem: string, onConfirmar: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n${mensagem}`)) onConfirmar();
  } else {
    Alert.alert(titulo, mensagem, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: onConfirmar },
    ]);
  }
}
