export type Role = 'professor' | 'coordenacao' | 'responsavel';

export interface Profile {
  id: string;
  nome: string;
  email: string;
  role: Role;
}

export interface Turma {
  id: string;
  nome: string;
  ano_letivo: number;
  imagem_url: string | null;
}

export interface Aluno {
  id: string;
  nome: string;
  turma_id: string;
  foto_url: string | null;
}

export interface TipoOcorrencia {
  id: string;
  nome: string;
  gravidade: number; // 1 leve, 2 media, 3 grave
  notificacao_imediata: boolean;
}

export interface Ocorrencia {
  id: string;
  aluno_id: string;
  professor_id: string;
  turma_id: string;
  tipo_id: string;
  disciplina: string | null;
  observacao: string | null;
  created_at: string;
}
