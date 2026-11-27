export interface Receita {
  id: number;
  nome: string;
  duracaoDoPreparoMinutos: number;
  ingredientes: string[];
  tutorialPreparo: string;
}

export interface ReceitaCreatePayload {
  nome: string;
  duracaoDoPreparoMinutos: number;
  ingredientes: string[];
  tutorialPreparo: string;
}

export type ReceitaPatchPayload = Partial<ReceitaCreatePayload>;

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export type ReceitaSortOption =
  | 'nome,asc'
  | 'nome,desc'
  | 'duracaoDoPreparoMinutos,asc'
  | 'duracaoDoPreparoMinutos,desc';

export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return '0 min';
  }
  const rounded = Math.round(minutes * 10) / 10;
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hours = Math.floor(rounded / 60);
  const remaining = Math.round((rounded - hours * 60) * 10) / 10;
  if (remaining === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${remaining}min`;
}
