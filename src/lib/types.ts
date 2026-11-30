export type Sexo = "Feminino" | "Masculino";

export interface Patient {
  id: string;
  nome: string;
  nascimento: string | null;
  sexo: Sexo | null;
  telefone: string | null;
  email: string | null;
  profissao: string | null;
  anamnese: Record<string, string>;
  fator_atividade: number;
  ajuste_kcal: number;
  proteina_gkg: number;
}

export interface Assessment {
  id: string;
  patient_id: string;
  data: string;
  peso: number | null;
  altura: number | null;
  cintura: number | null;
  quadril: number | null;
  gordura_pct: number | null;
  obs: string | null;
}

export interface LabResult {
  nome: string;
  unidade: string;
  min: number | null;
  max: number | null;
  valor: number | null;
}

export interface LabCollection {
  id: string;
  patient_id: string;
  data: string;
  resultados: LabResult[];
  obs: string | null;
}

export interface RecallItem {
  refeicao: string;
  horario: string;
  local: string;
  alimento: string;
  quantidade: string;
  obs: string;
}

export interface Recall {
  id: string;
  patient_id: string;
  data: string;
  dia_tipico: boolean;
  itens: RecallItem[];
  liquidos: string | null;
  obs: string | null;
}

export interface Food {
  id: string;
  nome: string;
  carb: number;
  prot: number;
  gord: number;
  fonte: string | null;
}

/** carb/prot/gord são por 100 g, copiados do alimento no momento da escolha. */
export interface PlanItem {
  nome: string;
  qtd: number | null;
  medida: string;
  carb: number;
  prot: number;
  gord: number;
  obs: string;
}

export interface Meal {
  nome: string;
  horario: string;
  itens: PlanItem[];
}

export interface MealPlan {
  id: string;
  patient_id: string;
  nome: string;
  data: string;
  refeicoes: Meal[];
  orientacoes: string | null;
}
