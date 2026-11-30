import { useEffect, useState } from "react";
import { useAutosave, useList } from "../lib/hooks";
import { dataBR, fmt, hojeISO, statusExame } from "../lib/calc";
import { examesPadrao } from "../lib/defaults";
import type { LabCollection, LabResult } from "../lib/types";
import { Empty, Field, Num, Picker, Saved } from "../ui";

const cor = { "": "", Abaixo: "bg-amber-100 text-amber-800", Acima: "bg-red-100 text-red-800", Adequado: "bg-emerald-100 text-emerald-800" };

function Editor({ c, anterior, onLocal }: { c: LabCollection; anterior: LabCollection | null; onLocal: (c: LabCollection) => void }) {
  const { doc, set, status } = useAutosave<LabCollection>("lab_collections", c, onLocal);
  const upd = (i: number, patch: Partial<LabResult>) => set({ resultados: doc.resultados.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const antes = (nome: string) => anterior?.resultados.find((r) => r.nome === nome)?.valor ?? null;
  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="Data da coleta"><input className="inp" type="date" value={doc.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></Field>
        <Field label="Observações" className="min-w-[14rem] flex-1"><input className="inp" value={doc.obs ?? ""} onChange={(e) => set({ obs: e.target.value })} /></Field>
        <Saved status={status} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead><tr>{["Exame", "Unidade", "Ref. mín.", "Ref. máx.", "Resultado", "Status", anterior ? `Anterior (${dataBR(anterior.data)})` : "Anterior", ""].map((h) => <th key={h} className="th whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>
            {doc.resultados.map((r, i) => {
              const s = statusExame(r);
              return (
                <tr key={i}>
                  <td className="td"><input className="inp" aria-label="Exame" value={r.nome} onChange={(e) => upd(i, { nome: e.target.value })} /></td>
                  <td className="td w-24"><input className="inp" aria-label="Unidade" value={r.unidade} onChange={(e) => upd(i, { unidade: e.target.value })} /></td>
                  <td className="td w-24"><Num label="Referência mínima" value={r.min} onChange={(v) => upd(i, { min: v })} /></td>
                  <td className="td w-24"><Num label="Referência máxima" value={r.max} onChange={(v) => upd(i, { max: v })} /></td>
                  <td className="td w-28"><Num label={`Resultado de ${r.nome}`} value={r.valor} onChange={(v) => upd(i, { valor: v })} className="font-semibold" /></td>
                  <td className="td w-28"><div className={`rounded-md px-2 py-1.5 text-center text-xs font-semibold ${cor[s]}`}>{s || "—"}</div></td>
                  <td className="td w-32 text-right tabular-nums text-slate-500">{antes(r.nome) == null ? "—" : fmt(antes(r.nome), 1)}</td>
                  <td className="td w-8"><button className="btn-danger" aria-label={`Remover ${r.nome}`} onClick={() => set({ resultados: doc.resultados.filter((_, j) => j !== i) })}>✕</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="btn-ghost no-print mt-3" onClick={() => set({ resultados: [...doc.resultados, { nome: "", unidade: "", min: null, max: null, valor: null }] })}>+ Exame</button>
      <p className="mt-3 text-xs text-slate-500">As faixas de referência são valores usuais para adultos e variam por laboratório, sexo e idade. Confira com o laudo e ajuste: as faixas ajustadas são copiadas para a próxima coleta.</p>
    </section>
  );
}

export default function Exames({ patientId }: { patientId: string }) {
  const { rows, loading, erro, add, remove, patchLocal } = useList<LabCollection>("lab_collections", "patient_id", patientId, "data");
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { if (!rows.some((r) => r.id === sel)) setSel(rows.length ? rows[rows.length - 1].id : null); }, [rows, sel]);
  const idx = rows.findIndex((r) => r.id === sel);

  async function nova() {
    const base = rows.length ? rows[rows.length - 1].resultados.map((r) => ({ ...r, valor: null })) : examesPadrao();
    const c = await add({ patient_id: patientId, data: hojeISO(), resultados: base });
    if (c) setSel(c.id);
  }

  if (loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  return (
    <div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <Picker rows={rows} selected={sel} onSelect={setSel} label={(r) => dataBR(r.data)} onNew={() => void nova()} onDelete={(id) => void remove(id)} novo="Nova coleta" apagar="esta coleta de exames" />
      {idx < 0 ? <Empty>Nenhuma coleta de exames. Clique em “Nova coleta” para lançar B12, vitamina D, ferro, ferritina e os demais.</Empty>
        : <Editor key={rows[idx].id} c={rows[idx]} anterior={idx > 0 ? rows[idx - 1] : null} onLocal={patchLocal} />}
    </div>
  );
}
