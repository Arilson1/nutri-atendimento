import type { LabResult, Meal, PlanItem, Sexo } from "./types";

export const imc = (peso: number | null, altura: number | null) =>
  peso && altura ? peso / altura ** 2 : null;

/** Classificação da OMS para adultos. */
export function classeIMC(v: number | null): string {
  if (v == null) return "";
  if (v < 18.5) return "Baixo peso";
  if (v < 25) return "Eutrofia (adequado)";
  if (v < 30) return "Sobrepeso";
  if (v < 35) return "Obesidade grau I";
  if (v < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

export function idade(nascimento: string | null, hoje = new Date()): number | null {
  if (!nascimento) return null;
  const [y, m, d] = nascimento.split("-").map(Number);
  let anos = hoje.getFullYear() - y;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) anos--;
  return anos;
}

/** Taxa metabólica basal — Mifflin-St Jeor (1990). Altura em metros. */
export function tmb(peso: number | null, altura: number | null, anos: number | null, sexo: Sexo | null) {
  if (!peso || !altura || anos == null || !sexo) return null;
  return 10 * peso + 6.25 * altura * 100 - 5 * anos + (sexo === "Masculino" ? 5 : -161);
}

export const pesoSaudavel = (altura: number | null) =>
  altura ? { min: 18.5 * altura ** 2, max: 24.9 * altura ** 2 } : null;

export function statusExame(r: LabResult): "" | "Abaixo" | "Adequado" | "Acima" {
  if (r.valor == null) return "";
  if (r.min != null && r.valor < r.min) return "Abaixo";
  if (r.max != null && r.valor > r.max) return "Acima";
  return "Adequado";
}

/** Fatores de Atwater: 4 kcal/g carboidrato e proteína, 9 kcal/g gordura. */
export const kcal = (carb: number, prot: number, gord: number) => 4 * carb + 4 * prot + 9 * gord;

export interface Macros { carb: number; prot: number; gord: number; kcal: number }

export function macrosItem(i: PlanItem): Macros {
  const f = (i.qtd ?? 0) / 100;
  const carb = i.carb * f, prot = i.prot * f, gord = i.gord * f;
  return { carb, prot, gord, kcal: kcal(carb, prot, gord) };
}

export function soma(list: Macros[]): Macros {
  return list.reduce(
    (a, b) => ({ carb: a.carb + b.carb, prot: a.prot + b.prot, gord: a.gord + b.gord, kcal: a.kcal + b.kcal }),
    { carb: 0, prot: 0, gord: 0, kcal: 0 },
  );
}

export const macrosRefeicao = (m: Meal) => soma(m.itens.map(macrosItem));

export const fmt = (v: number | null | undefined, casas = 1) =>
  v == null || Number.isNaN(v) ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const dataBR = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "");
export const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
