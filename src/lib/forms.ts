import type { Pergunta, Resposta, TipoPergunta } from "./types";

export const TIPOS: { v: TipoPergunta; t: string }[] = [
  { v: "curta", t: "Resposta curta" },
  { v: "longa", t: "Resposta longa" },
  { v: "sim_nao", t: "Sim / Não" },
  { v: "escolha", t: "Uma opção" },
  { v: "multipla", t: "Várias opções" },
  { v: "numero", t: "Número" },
];

export const novaPergunta = (texto = "", tipo: TipoPergunta = "curta", opcoes: string[] = [], obrigatoria = false): Pergunta => ({
  id: crypto.randomUUID(), texto, tipo, opcoes, obrigatoria,
});

export const linkQuestionario = (token: string) => `${window.location.origin}/#/f/${token}`;

/** wa.me exige o número só com dígitos e com DDI; assume Brasil quando vier sem. */
export function linkWhatsApp(telefone: string | null, texto: string) {
  let n = (telefone ?? "").replace(/\D/g, "");
  if (n && n.length <= 11) n = `55${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

export const vazia = (r: Resposta | undefined) => r == null || (Array.isArray(r) ? r.length === 0 : r.trim() === "");

/** Perguntas obrigatórias sem resposta. */
export const faltando = (perguntas: Pergunta[], respostas: Record<string, Resposta>) =>
  perguntas.filter((p) => p.obrigatoria && p.texto.trim() && vazia(respostas[p.id]));

export const textoResposta = (r: Resposta | undefined) => (r == null ? "" : Array.isArray(r) ? r.join(", ") : r);

/** Modelo pronto para a nutricionista não começar do zero. */
export const modeloExemplo = () => ({
  titulo: "Pré-consulta: emagrecimento",
  descricao: "Responda com calma antes da nossa consulta. Leva uns 10 minutos e me ajuda a preparar um plano feito para você.",
  perguntas: [
    novaPergunta("Qual é o seu principal objetivo com o acompanhamento?", "longa", [], true),
    novaPergunta("Peso atual aproximado (kg)", "numero"),
    novaPergunta("Altura (m)", "numero"),
    novaPergunta("Tem alguma doença diagnosticada?", "curta"),
    novaPergunta("Usa algum medicamento ou suplemento? Quais?", "curta"),
    novaPergunta("Tem alergia ou intolerância alimentar?", "curta"),
    novaPergunta("Como é a qualidade do seu sono?", "escolha", ["Boa", "Regular", "Ruim"]),
    novaPergunta("Quantos litros de água bebe por dia?", "escolha", ["Menos de 1 L", "1 a 2 L", "Mais de 2 L"]),
    novaPergunta("Pratica atividade física?", "sim_nao", [], true),
    novaPergunta("Se sim, qual, quantas vezes por semana e por quanto tempo?", "curta"),
    novaPergunta("Como funciona o seu intestino?", "escolha", ["Todo dia", "Dia sim, dia não", "Preso (menos de 3x por semana)", "Solto"]),
    novaPergunta("Quais refeições você costuma fazer?", "multipla", ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia"]),
    novaPergunta("Descreva o que você comeu ontem, do café da manhã até dormir.", "longa"),
    novaPergunta("Alimentos que você não gosta ou não come de jeito nenhum", "curta"),
    novaPergunta("Tem mais alguma coisa que eu deva saber?", "longa"),
  ],
});
