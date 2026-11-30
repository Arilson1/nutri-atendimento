import { confirmar } from "../dialog";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAutosave, useList } from "../lib/hooks";
import { fmt, kcal } from "../lib/calc";
import { ALIMENTOS_INICIAIS } from "../lib/defaults";
import type { Food } from "../lib/types";
import { Num, Saved } from "../ui";

function Row({ food, novo, onLocal, onDelete }: { food: Food; novo: boolean; onLocal: (f: Food) => void; onDelete: () => void }) {
  const { doc, set, status } = useAutosave<Food>("foods", food, onLocal);
  return (
    <tr className={novo ? "bg-amber-50" : ""}>
      <td className="td min-w-[12rem]"><input className="inp" aria-label="Alimento" placeholder="Nome do alimento" autoFocus={novo} value={doc.nome} onChange={(e) => set({ nome: e.target.value })} /></td>
      <td className="td w-24"><Num label="Carboidrato" value={doc.carb} onChange={(v) => set({ carb: v ?? 0 })} /></td>
      <td className="td w-24"><Num label="Proteína" value={doc.prot} onChange={(v) => set({ prot: v ?? 0 })} /></td>
      <td className="td w-24"><Num label="Gordura" value={doc.gord} onChange={(v) => set({ gord: v ?? 0 })} /></td>
      <td className="td w-20"><div className="calc text-right">{fmt(kcal(doc.carb, doc.prot, doc.gord), 0)}</div></td>
      <td className="td hidden md:table-cell"><input className="inp" aria-label="Fonte" value={doc.fonte ?? ""} onChange={(e) => set({ fonte: e.target.value })} /></td>
      <td className="td w-28 whitespace-nowrap text-right"><Saved status={status} /> <button className="btn-danger" aria-label={`Apagar ${doc.nome}`} onClick={async () => { if (!doc.nome || (await confirmar({ titulo: `Apagar “${doc.nome}”?`, texto: "O alimento sai da tabela. Os planos já montados com ele não mudam." }))) onDelete(); }}>✕</button></td>
    </tr>
  );
}

export default function Foods() {
  const { rows, loading, erro, add, remove, patchLocal, reload } = useList<Food>("foods", null, null, "nome");
  const [busca, setBusca] = useState("");
  const seeded = useRef(false);
  const [novoId, setNovoId] = useState<string | null>(null);

  // O alimento novo entra no topo da lista, já pronto para digitar o nome.
  async function novo() {
    setBusca("");
    const f = await add({ nome: "" });
    if (f) { setNovoId(f.id); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  // Primeira vez: carrega a lista inicial de alimentos.
  useEffect(() => {
    if (loading || rows.length > 0 || seeded.current) return;
    seeded.current = true;
    void supabase.from("foods").insert(ALIMENTOS_INICIAIS).then(() => reload());
  }, [loading, rows.length, reload]);

  const lista = rows
    .filter((f) => f.id === novoId || f.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => Number(b.id === novoId) - Number(a.id === novoId));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand">Tabela de alimentos</h1>
          <p className="text-sm text-slate-500">Valores por 100 g. As kcal são calculadas pelos macros (4 / 4 / 9). Confira com a TACO ou o rótulo.</p>
        </div>
        <div className="flex gap-2">
          <input className="inp w-48" placeholder="Buscar alimento" aria-label="Buscar alimento" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button className="btn whitespace-nowrap" onClick={() => void novo()}>+ Alimento</button>
        </div>
      </div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[640px]">
          <thead><tr>
            <th className="th">Alimento</th><th className="th">Carb. (g)</th><th className="th">Prot. (g)</th><th className="th">Gord. (g)</th><th className="th">Kcal</th>
            <th className="th hidden md:table-cell">Fonte / observação</th><th className="th" />
          </tr></thead>
          <tbody>{lista.map((f) => <Row key={f.id} food={f} novo={f.id === novoId} onLocal={patchLocal} onDelete={() => void remove(f.id)} />)}</tbody>
        </table>
        {loading && <p className="p-4 text-sm text-slate-500">Carregando…</p>}
      </div>
    </div>
  );
}
