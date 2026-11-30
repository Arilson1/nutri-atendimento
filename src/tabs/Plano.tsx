import { confirmar } from "../dialog";
import { useEffect, useState } from "react";
import { useAutosave, useList } from "../lib/hooks";
import { dataBR, fmt, hojeISO, macrosItem, macrosRefeicao, soma } from "../lib/calc";
import { PROFISSIONAL, planoVazio } from "../lib/defaults";
import type { Food, Meal, MealPlan, Patient, PlanItem } from "../lib/types";
import type { Metas } from "../pages/PatientPage";
import { Empty, Field, Num, Picker, Saved } from "../ui";

function Resumo({ plano, metas }: { plano: MealPlan; metas: Metas }) {
  const t = soma(plano.refeicoes.map(macrosRefeicao));
  const pct = (g: number, f: number) => (t.kcal > 0 ? (g * f) / t.kcal : 0);
  const dif = metas.kcal == null ? null : t.kcal - metas.kcal;
  const barra = (nome: string, g: number, f: number, cor: string) => (
    <div>
      <div className="flex justify-between text-xs"><span className="font-semibold">{nome}</span><span className="tabular-nums">{fmt(g)} g · {fmt(pct(g, f) * 100, 0)}%</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full ${cor}`} style={{ width: `${Math.min(100, pct(g, f) * 100)}%` }} /></div>
    </div>
  );
  return (
    <section className="card grid gap-4 md:grid-cols-[auto_1fr]">
      <div className="rounded-lg bg-brand px-5 py-3 text-white">
        <div className="text-xs uppercase tracking-wide text-white/80">Total do plano</div>
        <div className="text-3xl font-bold tabular-nums">{fmt(t.kcal, 0)} kcal</div>
        <div className="text-sm text-white/90">
          {metas.kcal == null ? "Meta: preencha a aba Avaliação" : `Meta ${fmt(metas.kcal, 0)} kcal · ${dif! > 0 ? "+" : ""}${fmt(dif, 0)}`}
        </div>
      </div>
      <div className="grid content-center gap-2">
        {barra("Carboidrato", t.carb, 4, "bg-amber-500")}
        {barra("Proteína", t.prot, 4, "bg-brand")}
        {barra("Gordura", t.gord, 9, "bg-rose-500")}
        <div className="text-xs text-slate-600">
          Proteína: {metas.peso ? `${fmt(t.prot / metas.peso, 2)} g/kg` : "—"}
          {metas.proteina != null && ` · meta ${fmt(metas.proteina, 0)} g/dia`}
        </div>
      </div>
    </section>
  );
}

function Editor({ plano, foods, metas, paciente, onLocal }: { plano: MealPlan; foods: Food[]; metas: Metas; paciente: string; onLocal: (p: MealPlan) => void }) {
  const { doc, set, status } = useAutosave<MealPlan>("meal_plans", plano, onLocal);
  const updMeal = (mi: number, patch: Partial<Meal>) => set({ refeicoes: doc.refeicoes.map((m, j) => (j === mi ? { ...m, ...patch } : m)) });
  const updItem = (mi: number, ii: number, patch: Partial<PlanItem>) =>
    updMeal(mi, { itens: doc.refeicoes[mi].itens.map((x, j) => (j === ii ? { ...x, ...patch } : x)) });
  const escolher = (mi: number, ii: number, nome: string) => {
    const f = foods.find((x) => x.nome.toLowerCase() === nome.trim().toLowerCase());
    updItem(mi, ii, f ? { nome: f.nome, carb: f.carb, prot: f.prot, gord: f.gord } : { nome, carb: 0, prot: 0, gord: 0 });
  };
  const [foco, setFoco] = useState<string | null>(null);
  const cadastrado = (nome: string) => foods.some((x) => x.nome.toLowerCase() === nome.trim().toLowerCase());

  return (
    <div className="space-y-4">
      <div className="hidden items-center gap-4 rounded-xl bg-brand px-5 py-3 [print-color-adjust:exact] print:flex">
        <img src="/logo.png" alt="Suzane Carvalho, nutricionista" className="h-24" />
        <div className="text-white">
          <h1 className="text-xl font-bold">{doc.nome}</h1>
          <p className="text-sm text-white/90">{paciente} · {dataBR(doc.data)}</p>
        </div>
        <div className="ml-auto text-right text-sm text-white/90">
          <p className="font-semibold text-accent">{PROFISSIONAL.nome}</p>
          <p>{PROFISSIONAL.titulo} · {PROFISSIONAL.crn}</p>
          <p>{PROFISSIONAL.contato}</p>
        </div>
      </div>
      <section className="card no-print flex flex-wrap items-end gap-3">
        <Field label="Nome do plano" className="min-w-[14rem] flex-1"><input className="inp" value={doc.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
        <Field label="Data"><input className="inp" type="date" value={doc.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></Field>
        <Saved status={status} />
        <button className="btn" onClick={() => window.print()}>Imprimir / salvar PDF</button>
      </section>
      <Resumo plano={doc} metas={metas} />
      <datalist id="alimentos">{foods.filter((f) => f.nome.trim()).map((f) => <option key={f.id} value={f.nome} />)}</datalist>
      {doc.refeicoes.map((m, mi) => {
        const sub = macrosRefeicao(m);
        return (
          <section key={mi} className={`card overflow-hidden p-0 print:break-inside-avoid ${m.itens.length === 0 ? "print:hidden" : ""}`}>
            <div className="flex flex-wrap items-center gap-2 bg-brand px-3 py-2">
              <input className="min-w-0 flex-1 bg-transparent text-sm font-bold uppercase text-white outline-none placeholder:text-white/60" aria-label="Nome da refeição" value={m.nome} onChange={(e) => updMeal(mi, { nome: e.target.value })} />
              <input className="w-24 rounded bg-white/15 px-2 py-1 text-sm text-white outline-none placeholder:text-white/60 print:bg-transparent print:text-right print:placeholder:text-transparent" aria-label="Horário" placeholder="Horário" value={m.horario} onChange={(e) => updMeal(mi, { horario: e.target.value })} />
              <button className="no-print rounded px-2 py-1 text-sm text-white/80 hover:text-white" aria-label={`Remover refeição ${m.nome}`} onClick={async () => { if (m.itens.length === 0 || (await confirmar({ titulo: `Remover “${m.nome}”?`, texto: "Os alimentos desta refeição saem do plano.", confirmar: "Remover" }))) set({ refeicoes: doc.refeicoes.filter((_, k) => k !== mi) }); }}>✕</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px]">
                <thead><tr className="bg-brand-light text-left text-xs font-semibold text-brand">
                  {["Alimento", "Qtd. (g)", "Medida caseira", "Carb. (g)", "Prot. (g)", "Gord. (g)", "Kcal", "Observação / substituição", ""].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}
                </tr></thead>
                <tbody>
                  {m.itens.map((it, ii) => {
                    const mc = macrosItem(it), ok = !it.nome || cadastrado(it.nome) || mc.kcal > 0;
                    return (
                      <tr key={ii}>
                        <td className="td min-w-[14rem]">
                          <input className="inp" list="alimentos" aria-label="Alimento" placeholder="Escolha ou digite" autoFocus={foco === `${mi}-${ii}`} value={it.nome} onChange={(e) => escolher(mi, ii, e.target.value)} />
                          {!ok && <div className="no-print mt-0.5 text-xs text-amber-700">Não está na tabela de alimentos: sem macros.</div>}
                        </td>
                        <td className="td w-20"><Num label="Quantidade em gramas" value={it.qtd} onChange={(v) => updItem(mi, ii, { qtd: v })} /></td>
                        <td className="td w-40"><input className="inp" aria-label="Medida caseira" value={it.medida} onChange={(e) => updItem(mi, ii, { medida: e.target.value })} /></td>
                        {[mc.carb, mc.prot, mc.gord].map((v, k) => <td key={k} className="td w-20 text-right tabular-nums">{fmt(v)}</td>)}
                        <td className="td w-20 text-right font-semibold tabular-nums">{fmt(mc.kcal, 0)}</td>
                        <td className="td"><input className="inp" aria-label="Observação" value={it.obs} onChange={(e) => updItem(mi, ii, { obs: e.target.value })} /></td>
                        <td className="td no-print w-8"><button className="btn-danger" aria-label="Remover alimento" onClick={() => updMeal(mi, { itens: m.itens.filter((_, j) => j !== ii) })}>✕</button></td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 text-sm font-semibold">
                    <td className="px-2 py-1.5" colSpan={3}>
                      <button className="no-print mr-3 font-medium text-brand hover:underline" onClick={() => { setFoco(`${mi}-${m.itens.length}`); updMeal(mi, { itens: [...m.itens, { nome: "", qtd: null, medida: "", carb: 0, prot: 0, gord: 0, obs: "" }] }); }}>+ alimento</button>
                      Subtotal
                    </td>
                    <td className="px-2 text-right tabular-nums">{fmt(sub.carb)}</td><td className="px-2 text-right tabular-nums">{fmt(sub.prot)}</td>
                    <td className="px-2 text-right tabular-nums">{fmt(sub.gord)}</td><td className="px-2 text-right tabular-nums">{fmt(sub.kcal, 0)}</td><td colSpan={2} />
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      <button className="btn-ghost no-print" onClick={() => set({ refeicoes: [...doc.refeicoes, { nome: "Nova refeição", horario: "", itens: [] }] })}>+ Refeição</button>
      <section className="card">
        <Field label="Orientações gerais"><textarea className="inp" rows={4} value={doc.orientacoes ?? ""} onChange={(e) => set({ orientacoes: e.target.value })} /></Field>
      </section>
    </div>
  );
}

export default function Plano({ p, metas }: { p: Patient; metas: Metas }) {
  const { rows, loading, erro, add, remove, patchLocal } = useList<MealPlan>("meal_plans", "patient_id", p.id, "data");
  const foods = useList<Food>("foods", null, null, "nome");
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { if (!rows.some((r) => r.id === sel)) setSel(rows.length ? rows[rows.length - 1].id : null); }, [rows, sel]);
  const atual = rows.find((r) => r.id === sel);

  async function novo() {
    const r = await add({ patient_id: p.id, data: hojeISO(), nome: `Plano alimentar ${rows.length + 1}`, refeicoes: planoVazio() });
    if (r) setSel(r.id);
  }

  if (loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  return (
    <div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <Picker rows={rows} selected={sel} onSelect={setSel} label={(r) => `${r.nome} · ${dataBR(r.data)}`} onNew={() => void novo()} onDelete={(id) => void remove(id)} novo="Novo plano" apagar="este plano alimentar" />
      {!foods.loading && foods.rows.length === 0 && <p className="no-print mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800">A tabela de alimentos está vazia. Abra <a className="font-semibold underline" href="#/alimentos">Alimentos</a> uma vez para carregar a lista inicial.</p>}
      {atual ? <Editor key={atual.id} plano={atual} foods={foods.rows} metas={metas} paciente={p.nome} onLocal={patchLocal} /> : <Empty>Nenhum plano alimentar. Clique em “Novo plano”.</Empty>}
    </div>
  );
}
