import { useEffect, useState } from "react";
import { useAutosave, useList } from "../lib/hooks";
import { dataBR, hojeISO } from "../lib/calc";
import { REFEICOES } from "../lib/defaults";
import type { Recall, RecallItem } from "../lib/types";
import { Empty, Field, Picker, Saved } from "../ui";

function Editor({ r, onLocal }: { r: Recall; onLocal: (r: Recall) => void }) {
  const { doc, set, status } = useAutosave<Recall>("recalls", r, onLocal);
  const upd = (i: number, patch: Partial<RecallItem>) => set({ itens: doc.itens.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const txt = (i: number, k: keyof RecallItem, label: string, cls = "") => (
    <input className={`inp ${cls}`} aria-label={label} placeholder={label} value={doc.itens[i][k]} onChange={(e) => upd(i, { [k]: e.target.value })} />
  );
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Data referida"><input className="inp" type="date" value={doc.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></Field>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={doc.dia_tipico} onChange={(e) => set({ dia_tipico: e.target.checked })} /> Foi um dia típico</label>
        <span className="ml-auto"><Saved status={status} /></span>
      </div>
      {REFEICOES.map((ref) => (
        <div key={ref}>
          <div className="mb-1 flex items-center justify-between rounded-md bg-brand-light px-3 py-1.5">
            <h3 className="text-sm font-bold text-brand">{ref}</h3>
            <button className="no-print text-sm font-medium text-brand hover:underline" onClick={() => set({ itens: [...doc.itens, { refeicao: ref, horario: "", local: "", alimento: "", quantidade: "", obs: "" }] })}>+ item</button>
          </div>
          {doc.itens.map((it, i) => it.refeicao !== ref ? null : (
            <div key={i} className="mb-1 grid grid-cols-2 gap-1 sm:grid-cols-[5rem_8rem_1fr_1fr_1fr_2rem]">
              {txt(i, "horario", "Horário")}{txt(i, "local", "Local")}{txt(i, "alimento", "Alimento / preparação")}
              {txt(i, "quantidade", "Quantidade (medida caseira)")}{txt(i, "obs", "Observações")}
              <button className="btn-danger" aria-label="Remover item" onClick={() => set({ itens: doc.itens.filter((_, j) => j !== i) })}>✕</button>
            </div>
          ))}
        </div>
      ))}
      <Field label="Líquidos no dia (água, café, sucos, refrigerante, álcool)"><input className="inp" value={doc.liquidos ?? ""} onChange={(e) => set({ liquidos: e.target.value })} /></Field>
      <Field label="Observações"><textarea className="inp" rows={3} value={doc.obs ?? ""} onChange={(e) => set({ obs: e.target.value })} /></Field>
    </section>
  );
}

export default function Recordatorio({ patientId }: { patientId: string }) {
  const { rows, loading, erro, add, remove, patchLocal } = useList<Recall>("recalls", "patient_id", patientId, "data");
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { if (!rows.some((r) => r.id === sel)) setSel(rows.length ? rows[rows.length - 1].id : null); }, [rows, sel]);
  const atual = rows.find((r) => r.id === sel);

  async function novo() {
    const itens = REFEICOES.map((refeicao) => ({ refeicao, horario: "", local: "", alimento: "", quantidade: "", obs: "" }));
    const r = await add({ patient_id: patientId, data: hojeISO(), itens });
    if (r) setSel(r.id);
  }

  if (loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  return (
    <div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <Picker rows={rows} selected={sel} onSelect={setSel} label={(r) => dataBR(r.data)} onNew={() => void novo()} onDelete={(id) => void remove(id)} novo="Novo recordatório" apagar="este recordatório" />
      {atual ? <Editor key={atual.id} r={atual} onLocal={patchLocal} /> : <Empty>Nenhum recordatório. Clique em “Novo recordatório” para registrar o que o paciente comeu nas últimas 24 horas.</Empty>}
    </div>
  );
}
