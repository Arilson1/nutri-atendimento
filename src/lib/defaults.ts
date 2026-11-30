import type { LabResult, Meal } from "./types";

/** Dados da profissional que saem no cabeçalho do plano impresso. */
export const PROFISSIONAL = { nome: "Suzane de Carvalho de Sousa", titulo: "Nutricionista", crn: "CRN 26101518", contato: "(21) 96806-7712" };

export const REFEICOES = ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia"];

export const planoVazio = (): Meal[] => REFEICOES.map((nome) => ({ nome, horario: "", itens: [] }));

export const FATORES = [
  { v: 1.2, t: "1,2 — sedentário" },
  { v: 1.375, t: "1,375 — leve" },
  { v: 1.55, t: "1,55 — moderado" },
  { v: 1.725, t: "1,725 — intenso" },
  { v: 1.9, t: "1,9 — muito intenso" },
];

export const ANAMNESE: { titulo: string; campos: string[] }[] = [
  {
    titulo: "Objetivo e histórico",
    campos: [
      "Objetivo principal", "Queixa principal", "Doenças diagnosticadas",
      "Histórico familiar (diabetes, hipertensão, etc.)", "Medicamentos em uso", "Suplementos em uso",
      "Alergias alimentares", "Intolerâncias alimentares", "Cirurgias / internações", "Já fez dieta antes? Como foi?",
    ],
  },
  {
    titulo: "Rotina",
    campos: [
      "Horário que acorda / dorme", "Qualidade do sono", "Ingestão de água (litros/dia)",
      "Funcionamento intestinal", "Atividade física (tipo, frequência, duração)", "Nível de estresse",
      "Consumo de álcool", "Fuma?", "Ciclo menstrual",
    ],
  },
  {
    titulo: "Hábitos alimentares",
    campos: [
      "Nº de refeições por dia", "Quem prepara as refeições?", "Onde faz as refeições", "Mastigação",
      "Apetite (horário de mais fome)", "Alimentos preferidos", "Aversões alimentares",
      "Consumo de doces / ultraprocessados", "Consumo de frituras / fast food", "Uso de sal, açúcar e adoçante",
      "Belisca entre as refeições?",
    ],
  },
  { titulo: "Observações", campos: ["Observações gerais"] },
];

/**
 * Faixas de referência usuais para adultos. Variam por laboratório, sexo e
 * idade: a nutricionista confere com o laudo e ajusta em cada coleta.
 */
const E = (nome: string, unidade: string, min: number | null, max: number | null): LabResult => ({ nome, unidade, min, max, valor: null });
export const examesPadrao = (): LabResult[] => [
  E("Vitamina B12", "pg/mL", 200, 900), E("Vitamina D (25-OH)", "ng/mL", 20, 60), E("Ácido fólico", "ng/mL", 3, 17),
  E("Ferro sérico", "µg/dL", 60, 170), E("Ferritina", "ng/mL", 30, 300), E("Zinco", "µg/dL", 70, 120),
  E("Magnésio", "mg/dL", 1.7, 2.6), E("Cálcio", "mg/dL", 8.5, 10.2),
  E("Hemoglobina", "g/dL", 12, 17.5), E("Hematócrito", "%", 36, 50), E("VCM", "fL", 80, 100),
  E("Glicemia de jejum", "mg/dL", 70, 99), E("Hemoglobina glicada (HbA1c)", "%", 4, 5.6), E("Insulina de jejum", "µUI/mL", 2.6, 24.9),
  E("Colesterol total", "mg/dL", null, 190), E("LDL-colesterol", "mg/dL", null, 130), E("HDL-colesterol", "mg/dL", 40, null),
  E("Triglicerídeos", "mg/dL", null, 150),
  E("TSH", "mUI/L", 0.4, 4.5), E("T4 livre", "ng/dL", 0.7, 1.8), E("TGO / AST", "U/L", 5, 40), E("TGP / ALT", "U/L", 7, 41),
  E("Gama-GT", "U/L", 8, 61), E("Creatinina", "mg/dL", 0.6, 1.3), E("Ureia", "mg/dL", 15, 45), E("Ácido úrico", "mg/dL", 2.5, 7),
  E("Proteína C reativa (PCR-us)", "mg/L", null, 3),
];

/** Valores aproximados por 100 g com base na TACO (UNICAMP, 4ª ed.) — conferir. */
export const ALIMENTOS_INICIAIS = [
  ["Arroz branco cozido", 28.1, 2.5, 0.2], ["Feijão carioca cozido", 13.6, 4.8, 0.5], ["Peito de frango grelhado", 0, 32.0, 2.5],
  ["Ovo de galinha cozido", 0.6, 13.3, 9.5], ["Pão francês", 58.6, 8.0, 3.1], ["Aveia em flocos", 66.6, 13.9, 8.5],
  ["Banana prata", 26.0, 1.3, 0.1], ["Maçã fuji com casca", 15.2, 0.3, 0.0], ["Batata-doce cozida", 18.4, 0.6, 0.1],
  ["Leite de vaca integral", 4.7, 3.2, 3.3], ["Azeite de oliva", 0, 0, 100.0], ["Alface crespa", 1.7, 1.3, 0.2], ["Tomate", 3.1, 1.1, 0.2],
].map(([nome, carb, prot, gord]) => ({ nome: nome as string, carb: carb as number, prot: prot as number, gord: gord as number, fonte: "TACO (aprox.) — conferir" }));
