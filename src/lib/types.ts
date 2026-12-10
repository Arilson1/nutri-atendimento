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

export type TipoPergunta = "curta" | "longa" | "sim_nao" | "escolha" | "multipla" | "numero";

export interface Pergunta {
  id: string;
  texto: string;
  tipo: TipoPergunta;
  /** Só para "escolha" e "multipla". */
  opcoes: string[];
  obrigatoria: boolean;
}

export interface FormTemplate {
  id: string;
  titulo: string;
  descricao: string | null;
  perguntas: Pergunta[];
  created_at: string;
}

export type Resposta = string | string[];

export interface FormRequest {
  id: string;
  patient_id: string;
  form_id: string | null;
  token: string;
  titulo: string;
  descricao: string | null;
  perguntas: Pergunta[];
  respostas: Record<string, Resposta> | null;
  respondido_em: string | null;
  created_at: string;
}

export interface Profile {
  user_id: string;
  email: string;
  nome: string;
  titulo: string;
  crn: string;
  contato: string;
  logo_url: string | null;
  cor: string;
  aprovado: boolean;
  is_admin: boolean;
  papel: "nutri" | "recepcao";
  /** Para a recepção: a nutri para quem ela trabalha. */
  nutri_id: string | null;
  created_at: string;
}

/** O que sai no plano impresso e no link do paciente. */
export type Marca = Pick<Profile, "nome" | "titulo" | "crn" | "logo_url" | "cor"> & { contato?: string };

/** O que a recepção pode ver de um paciente. */
export interface PacienteBasico {
  id: string;
  nome: string;
  nascimento: string | null;
  sexo: Sexo | null;
  telefone: string | null;
  email: string | null;
  created_at: string;
}

export type StatusAgenda = "agendado" | "confirmado" | "realizado" | "faltou" | "cancelado";

export interface Appointment {
  id: string;
  patient_id: string | null;
  paciente_nome: string;
  telefone: string | null;
  inicio: string;
  duracao_min: number;
  tipo: string;
  status: StatusAgenda;
  obs: string | null;
  created_at: string;
}

/** Campos do cartão de visita que aparecem na página pública. */
export interface CartaoDados {
  nome: string;
  titulo: string;
  crn: string;
  foto_url: string | null;
  bio: string;
  whatsapp: string;
  telefone: string;
  email: string;
  instagram: string;
  site: string;
  endereco_consultorio: string;
  link_agendamento: string;
}

/** Cartão de visita virtual da nutri (um por nutri). */
export interface Cartao extends CartaoDados {
  user_id: string;
  endereco: string;
  publicado: boolean;
}

/** O que a página pública recebe: o cartão mais a cor e a logo do perfil. */
export type CartaoPublico = CartaoDados & { cor: string; logo_url: string | null };
