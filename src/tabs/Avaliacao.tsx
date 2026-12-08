import { confirmar } from "../dialog";
import { useAutosave, type useList } from "../lib/hooks";
import { classeIMC, dataBR, fmt, hojeISO, imc, pesoSaudavel } from "../lib/calc";
import { FATORES } from "../lib/defaults";
import type { Assessment, Patient } from "../lib/types";
import type { Metas } from "../pages/PatientPage";
import { Empty, Field, Num } from "../ui";

const corIMC = (c: string) =>
  c.startsWith("Eutrofia") ? "bg-emerald-100 text-emerald-800" : c.startsWith("Obesidade") ? "bg-red-100 text-red-800" : c ? "bg-amber-100 text-amber-800" : "";

function Row({ a, n, pesoInicial, onLocal, onDelete }: { a: Assessment; n: number; pesoInicial: number | null; onLocal: (a: Assessment) => void; onDelete: () => void }) {
  const { doc, set } = useAutosave<Assessment>("assessments", a, onLocal);
  const v = imc(doc.peso, doc.altura), classe = classeIMC(v);
  const gorda = doc.peso != null && doc.gordura_pct != null ? (doc.peso * doc.gordura_pct) / 100 : null;
  return (
    <tr>
      <td className="td text-center text-slate-500">{n}</td>
      <td className="td"><input className="inp" type="date" aria-label="Data" value={doc.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></td>
      <td className="td"><Num label="Peso (kg)" value={doc.peso} onChange={(x) => set({ peso: x })} /></td>
      <td className="td"><Num label="Altura (m)" value={doc.altura} onChange={(x) => set({ altura: x })} placeholder="1,65" /></td>
      <td className="td"><div className="calc text-right">{fmt(v)}</div></td>
      <td className="td"><div className={`rounded-md px-2 py-1.5 text-xs font-semibold ${corIMC(classe)}`}>{classe || "—"}</div></td>
      <td className="td"><Num label="Cintura (cm)" value={doc.cintura} onChange={(x) => set({ cintura: x })} /></td>
      <td className="td"><Num label="Quadril (cm)" value={doc.quadril} onChange={(x) => set({ quadril: x })} /></td>
      <td className="td"><div className="calc text-right">{fmt(doc.cintura && doc.quadril ? doc.cintura / doc.quadril : null, 2)}</div></td>
      <td className="td"><Num label="% de gordura" value={doc.gordura_pct} onChange={(x) => set({ gordura_pct: x })} /></td>
      <td className="td"><div className="calc text-right">{fmt(gorda)}</div></td>
      <td className="td"><div className="calc text-right">{fmt(gorda != null && doc.peso != null ? doc.peso - gorda : null)}</div></td>
      <td className="td"><div className="calc text-right">{doc.peso != null && pesoInicial != null ? `${doc.peso - pesoInicial > 0 ? "+" : ""}${fmt(doc.peso - pesoInicial)}` : "—"}</div></td>
      <td className="td"><input className="inp min-w-[10rem]" aria-label="Observações" value={doc.obs ?? ""} onChange={(e) => set({ obs: e.target.value })} /></td>
      <td className="td"><button className="btn-danger" aria-label={`Apagar consulta ${n}`} onClick={async () => { if (await confirmar({ titulo: `Apagar a consulta ${n}?`, texto: "Peso, medidas e observações desta consulta serão apagados. Não dá para desfazer." })) onDelete(); }}>✕</button></td>
    </tr>
  );
}

function Grafico({ pontos }: { pontos: { data: string; peso: number }[] }) {
  if (pontos.length < 2) return <p className="text-sm text-slate-500">O gráfico aparece a partir de duas consultas com peso.</p>;
  const W = 520, H = 180, px = 40, py = 20;
  const ys = pontos.map((p) => p.peso), lo = Math.min(...ys) - 1, hi = Math.max(...ys) + 1;
  const x = (i: number) => px + (i * (W - 2 * px)) / (pontos.length - 1);
  const y = (v: number) => H - py - ((v - lo) * (H - 2 * py)) / (hi - lo);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl" role="img" aria-label="Evolução do peso por consulta">
      {[lo, (lo + hi) / 2, hi].map((v) => (
        <g key={v}><line x1={px} x2={W - px} y1={y(v)} y2={y(v)} stroke="#e2e8f0" /><text x={px - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#64748b">{fmt(v)}</text></g>
      ))}
      <polyline fill="none" stroke="rgb(var(--brand))" strokeWidth="2.5" points={pontos.map((p, i) => `${x(i)},${y(p.peso)}`).join(" ")} />
      {pontos.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.peso)} r="4" fill="#fff" stroke="rgb(var(--brand))" strokeWidth="1.5" />
          <text x={x(i)} y={y(p.peso) - 8} textAnchor="middle" fontSize="10" fill="#0f172a">{fmt(p.peso)}</text>
          <text x={x(i)} y={H - 4} textAnchor="middle" fontSize="9" fill="#64748b">{dataBR(p.data).slice(0, 5)}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Avaliacao({ p, set, av, metas }: {
  p: Patient; set: (patch: Partial<Patient>) => void; av: ReturnType<typeof useList<Assessment>>; metas: Metas;
}) {
  const rows = av.rows;
  const pesoInicial = rows.find((a) => a.peso != null)?.peso ?? null;
  const faixa = pesoSaudavel(metas.altura);
  const falta = [!metas.peso && "peso", !metas.altura && "altura", metas.anos == null && "data de nascimento", !p.sexo && "sexo"].filter(Boolean);

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h2 mb-0 flex-1">Consultas</h2>
          <button className="btn no-print ml-3" onClick={() => void av.add({ patient_id: p.id, data: hojeISO(), altura: metas.altura })}>+ Nova consulta</button>
        </div>
        {av.erro && <p className="text-sm text-red-700" role="alert">{av.erro}</p>}
        {rows.length === 0 ? <Empty>Nenhuma consulta. Clique em “Nova consulta” e lance peso e altura: o IMC sai sozinho.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead><tr>{["Nº", "Data", "Peso (kg)", "Altura (m)", "IMC", "Classificação", "Cintura (cm)", "Quadril (cm)", "RCQ", "% gordura", "M. gorda (kg)", "M. magra (kg)", "Variação (kg)", "Observações", ""].map((h) => <th key={h} className="th whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{rows.map((a, i) => <Row key={a.id} a={a} n={i + 1} pesoInicial={pesoInicial} onLocal={av.patchLocal} onDelete={() => void av.remove(a.id)} />)}</tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">Classificação do IMC da OMS para adultos. Não se aplica a crianças, gestantes e idosos. A variação é em relação à primeira consulta.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2">Necessidade energética</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fator de atividade">
              <select className="inp" value={p.fator_atividade} onChange={(e) => set({ fator_atividade: Number(e.target.value) })}>
                {FATORES.map((f) => <option key={f.v} value={f.v}>{f.t}</option>)}
              </select>
            </Field>
            <Field label="Ajuste calórico (kcal/dia)"><Num value={p.ajuste_kcal} onChange={(v) => set({ ajuste_kcal: v ?? 0 })} placeholder="-400" /></Field>
            <Field label="Taxa metabólica basal"><div className="calc">{fmt(metas.tmb, 0)} kcal</div></Field>
            <Field label="Gasto energético total"><div className="calc">{fmt(metas.get, 0)} kcal</div></Field>
            <Field label="Meta de proteína (g por kg)"><Num value={p.proteina_gkg} onChange={(v) => set({ proteina_gkg: v ?? 0 })} /></Field>
            <Field label="Meta de proteína"><div className="calc">{fmt(metas.proteina, 0)} g/dia</div></Field>
            <div className="col-span-2 rounded-lg bg-brand px-4 py-3 text-white">
              <div className="text-xs uppercase tracking-wide text-white/80">Meta de calorias</div>
              <div className="text-2xl font-bold">{fmt(metas.kcal, 0)} kcal/dia</div>
            </div>
            <Field label="Peso saudável (IMC 18,5 a 24,9)" className="col-span-2">
              <div className="calc">{faixa ? `${fmt(faixa.min)} a ${fmt(faixa.max)} kg` : "—"}</div>
            </Field>
          </div>
          {falta.length > 0 && <p className="mt-2 text-xs text-amber-700">Para calcular, falta: {falta.join(", ")}.</p>}
          <p className="mt-2 text-xs text-slate-500">Equação de Mifflin-St Jeor com o último peso e altura lançados. Ajuste negativo = déficit, positivo = superávit.</p>
        </section>
        <section className="card">
          <h2 className="h2">Evolução do peso</h2>
          <Grafico pontos={rows.filter((a) => a.peso != null).map((a) => ({ data: a.data, peso: a.peso as number }))} />
        </section>
      </div>
    </div>
  );
}
