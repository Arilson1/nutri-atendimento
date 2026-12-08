/**
 * Tema de cores do sistema a partir da cor escolhida pela nutri em "Meu perfil".
 * O Tailwind lê as cores de variáveis CSS (ver tailwind.config.js), então trocar
 * as variáveis repinta o sistema inteiro: menu, botões, abas, tabelas e agenda.
 */
export const COR_PADRAO = "#5C4A45";

type RGB = [number, number, number];
const CHAVE = "tema-cor";

function hexParaRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}
const mistura = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
const luz = ([r, g, b]: RGB) => {
  const l = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b);
};
const BRANCO: RGB = [255, 255, 255], PRETO: RGB = [0, 0, 0];

/** Escurece cores claras demais até o texto branco ficar legível em cima delas (contraste 4.5:1). */
function legivel(c: RGB): RGB {
  let x = c;
  for (let i = 0; i < 20 && 1.05 / (luz(x) + 0.05) < 4.5; i++) x = mistura(x, PRETO, 0.08);
  return x;
}

export function paleta(hex: string | null | undefined) {
  const base = legivel(hexParaRgb(hex ?? "") ?? (hexParaRgb(COR_PADRAO) as RGB));
  return {
    brand: base,
    "brand-dark": mistura(base, PRETO, 0.22),
    "brand-light": mistura(base, BRANCO, 0.86),
    "brand-soft": mistura(base, BRANCO, 0.955),
    accent: mistura(base, BRANCO, 0.45),
  };
}

export function aplicarTema(hex: string | null | undefined, lembrar = false) {
  const p = paleta(hex);
  const raiz = document.documentElement.style;
  for (const [k, v] of Object.entries(p)) raiz.setProperty(`--${k}`, v.join(" "));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", `rgb(${p.brand.join(",")})`);
  if (lembrar) try { localStorage.setItem(CHAVE, hex ?? ""); } catch { /* só conveniência */ }
}

/** Na abertura, usa a última cor deste aparelho para a tela de login não piscar outra cor. */
export function temaInicial() {
  let c: string | null = null;
  try { c = localStorage.getItem(CHAVE); } catch { /* idem */ }
  aplicarTema(c || COR_PADRAO);
}
