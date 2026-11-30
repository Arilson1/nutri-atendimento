import { describe, expect, it } from "vitest";
import { classeIMC, idade, imc, kcal, macrosItem, statusExame, tmb } from "./calc";

describe("cálculos", () => {
  it("IMC e classificação", () => {
    expect(imc(78.5, 1.65)).toBeCloseTo(28.83, 2);
    expect(classeIMC(28.83)).toBe("Sobrepeso");
    expect(classeIMC(18.4)).toBe("Baixo peso");
    expect(classeIMC(24.9)).toBe("Eutrofia (adequado)");
    expect(classeIMC(40)).toBe("Obesidade grau III");
    expect(imc(null, 1.6)).toBeNull();
  });
  it("idade considera se já fez aniversário", () => {
    expect(idade("1990-05-14", new Date(2026, 10, 30))).toBe(36);
    expect(idade("1990-12-01", new Date(2026, 10, 30))).toBe(35);
  });
  it("TMB Mifflin-St Jeor", () => {
    expect(tmb(78.5, 1.65, 36, "Feminino")).toBeCloseTo(1475.25, 2);
    expect(tmb(78.5, 1.65, 36, "Masculino")).toBeCloseTo(1641.25, 2);
    expect(tmb(78.5, 1.65, null, "Feminino")).toBeNull();
  });
  it("status do exame respeita faixas abertas", () => {
    const base = { nome: "x", unidade: "" };
    expect(statusExame({ ...base, min: 20, max: 60, valor: 18 })).toBe("Abaixo");
    expect(statusExame({ ...base, min: null, max: 190, valor: 205 })).toBe("Acima");
    expect(statusExame({ ...base, min: 40, max: null, valor: 48 })).toBe("Adequado");
    expect(statusExame({ ...base, min: 40, max: null, valor: null })).toBe("");
  });
  it("macros do item proporcional aos gramas", () => {
    const m = macrosItem({ nome: "Pão francês", qtd: 50, medida: "", carb: 58.6, prot: 8, gord: 3.1, obs: "" });
    expect(m.carb).toBeCloseTo(29.3);
    expect(m.kcal).toBeCloseTo(147.15);
    expect(kcal(0, 0, 100)).toBe(900);
  });
});
