import { dataBR, fmt } from "./lib/calc";

export interface Ponto { data: string; v: number; cor?: string }

const dia = (iso: string) => new Date(`${iso}T12:00`).getTime();

/**
 * Gráfico de linha simples em SVG, com o eixo X proporcional às datas
 * (consultas com intervalos diferentes ficam no lugar certo) e uma faixa
 * opcional de referência (peso saudável, IMC adequado, valor de referência do exame).
 */
export default function GraficoLinha({ pontos, faixa, casas = 1, unidade = "", titulo, altura = 190 }: {
  pontos: Ponto[]; faixa?: { min: number | null; max: number | null } | null; casas?: number; unidade?: string; titulo: string; altura?: number;
}) {
  const W = 560, H = altura, pl = 44, pr = 18, pt = 22, pb = 26;
  const ord = [...pontos].sort((a, b) => dia(a.data) - dia(b.data));
  const vs = ord.map((p) => p.v);
  // A escala segue os valores do paciente. A faixa de referência só puxa a escala
  // até a borda mais próxima quando está toda acima ou toda abaixo dos valores,
  // para mostrar o quanto falta sem achatar a linha.
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (faixa?.max != null && faixa.max < lo) lo = faixa.max;
  if (faixa?.min != null && faixa.min > hi) hi = faixa.min;
  const folga = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.18;
  lo -= folga; hi += folga;
  const passo = ((bruto) => { const e = 10 ** Math.floor(Math.log10(bruto)); const f = bruto / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; })((hi - lo) / 3);
  const marcas: number[] = [];
  for (let v = Math.ceil(lo / passo) * passo; v <= hi + 1e-9; v += passo) marcas.push(v);
  const casasEixo = passo >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(passo)));
  const t0 = dia(ord[0].data), t1 = dia(ord[ord.length - 1].data);
  const ins = 16; // afasta o primeiro e o último ponto dos números do eixo
  const x = (p: Ponto, i: number) => pl + ins + (t1 === t0 ? (ord.length === 1 ? 0.5 : i / (ord.length - 1)) : (dia(p.data) - t0) / (t1 - t0)) * (W - pl - pr - 2 * ins);
  const y = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const mostrarDatas = ord.length <= 7 ? ord.map((_, i) => i) : [0, Math.floor((ord.length - 1) / 2), ord.length - 1];
  const fy = faixa && (faixa.min != null || faixa.max != null) ? { a: y(Math.min(faixa.max ?? hi, hi)), b: y(Math.max(faixa.min ?? lo, lo)) } : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${titulo}: ${ord.map((p) => `${dataBR(p.data)} ${fmt(p.v, casas)}${unidade}`).join(", ")}`}>
      {fy && fy.b > fy.a && <rect x={pl} y={fy.a} width={W - pl - pr} height={fy.b - fy.a} fill="rgb(16 185 129 / 0.09)" />}
      {marcas.map((v) => (
        <g key={v}>
          <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="#eef2f6" />
          <text x={pl - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">{fmt(v, casasEixo)}</text>
        </g>
      ))}
      {ord.length > 1 && (
        <>
          <path d={`M${x(ord[0], 0)},${H - pb} ${ord.map((p, i) => `L${x(p, i)},${y(p.v)}`).join(" ")} L${x(ord[ord.length - 1], ord.length - 1)},${H - pb} Z`} fill="rgb(var(--brand) / 0.07)" />
          <polyline fill="none" stroke="rgb(var(--brand))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={ord.map((p, i) => `${x(p, i)},${y(p.v)}`).join(" ")} />
        </>
      )}
      {ord.map((p, i) => (
        <g key={i}>
          <circle cx={x(p, i)} cy={y(p.v)} r="4.5" fill={p.cor ?? "#fff"} stroke={p.cor ? "#fff" : "rgb(var(--brand))"} strokeWidth="2" />
          <text x={x(p, i)} y={y(p.v) - 9} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0f172a">{fmt(p.v, casas)}</text>
          {mostrarDatas.includes(i) && <text x={x(p, i)} y={H - 7} textAnchor={i === 0 && ord.length > 1 ? "start" : i === ord.length - 1 && ord.length > 1 ? "end" : "middle"} fontSize="10" fill="#64748b">{dataBR(p.data).slice(0, 5)}{ord.length > 1 && dataBR(ord[0].data).slice(6) !== dataBR(ord[ord.length - 1].data).slice(6) ? `/${p.data.slice(2, 4)}` : ""}</text>}
        </g>
      ))}
    </svg>
  );
}
