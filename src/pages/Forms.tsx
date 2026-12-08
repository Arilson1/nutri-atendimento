import { useState } from "react";
import { confirmar } from "../dialog";
import { useAutosave, useList } from "../lib/hooks";
import { TIPOS, modeloExemplo, novaPergunta } from "../lib/forms";
import type { FormTemplate, Pergunta } from "../lib/types";
import { Empty, Field, Saved } from "../ui";

function Editor({ form, onLocal }: { form: FormTemplate; onLocal: (f: FormTemplate) => void }) {
  const { doc, set, status } = useAutosave<FormTemplate>("forms", form, onLocal);
  const [foco, setFoco] = useState<string | null>(null);
  const ps = doc.perguntas;
  const upd = (i: number, patch: Partial<Pergunta>) => set({ perguntas: ps.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const mover = (i: number, d: number) => {
    const n = [...ps];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    set({ perguntas: n });
  };

  return (
    <div className="space-y-4">
      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <a href="#/formularios" className="text-sm text-brand hover:underline">← Formulários</a>
          <Saved status={status} />
        </div>
        <Field label="Título do formulário (o paciente vê)">
          <input className="inp text-base font-semibold" placeholder="Ex.: Pré-consulta gestante" value={doc.titulo} onChange={(e) => set({ titulo: e.target.value })} />
        </Field>
        <Field label="Mensagem de abertura (opcional)">
          <textarea className="inp" rows={2} placeholder="Ex.: Responda com calma antes da consulta." value={doc.descricao ?? ""} onChange={(e) => set({ descricao: e.target.value })} />
        </Field>
      </section>

      {ps.map((p, i) => (
        <section key={p.id} className="card">
          <div className="flex flex-wrap items-start gap-2">
            <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
            <input className="inp min-w-[12rem] flex-1" aria-label={`Pergunta ${i + 1}`} placeholder="Escreva a pergunta"
              autoFocus={foco === p.id} value={p.texto} onChange={(e) => upd(i, { texto: e.target.value })} />
            <select className="inp w-auto" aria-label="Tipo de resposta" value={p.tipo}
              onChange={(e) => { const tipo = e.target.value as Pergunta["tipo"]; upd(i, { tipo, opcoes: (tipo === "escolha" || tipo === "multipla") && p.opcoes.length === 0 ? ["Opção 1", "Opção 2"] : p.opcoes }); }}>
              {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.t}</option>)}
            </select>
          </div>
          {(p.tipo === "escolha" || p.tipo === "multipla") && (
            <Field label="Opções (uma por linha)" className="ml-8 mt-2">
              <textarea className="inp" rows={Math.max(2, p.opcoes.length)} value={p.opcoes.join("\n")}
                onChange={(e) => upd(i, { opcoes: e.target.value.split("\n") })} />
            </Field>
          )}
          <div className="ml-8 mt-2 flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.obrigatoria} onChange={(e) => upd(i, { obrigatoria: e.target.checked })} /> Obrigatória</label>
            <span className="ml-auto flex gap-1">
              <button className="btn-ghost px-2" aria-label="Mover para cima" disabled={i === 0} onClick={() => mover(i, -1)}>↑</button>
              <button className="btn-ghost px-2" aria-label="Mover para baixo" disabled={i === ps.length - 1} onClick={() => mover(i, 1)}>↓</button>
              <button className="btn-danger" onClick={async () => {
                if (!p.texto.trim() || (await confirmar({ titulo: "Remover esta pergunta?", texto: p.texto, confirmar: "Remover" }))) set({ perguntas: ps.filter((_, j) => j !== i) });
              }}>Remover</button>
            </span>
          </div>
        </section>
      ))}
      {ps.length === 0 && <Empty>Nenhuma pergunta ainda.</Empty>}
      <button className="btn" onClick={() => { const n = novaPergunta(); setFoco(n.id); set({ perguntas: [...ps, n] }); }}>+ Pergunta</button>
      <p className="text-xs text-slate-500">Alterações aqui valem para os próximos envios. Quem já recebeu o link continua com as perguntas da época.</p>
    </div>
  );
}

export default function Forms({ id }: { id: string | null }) {
  const { rows, loading, erro, add, remove, patchLocal } = useList<FormTemplate>("forms", null, null, "titulo");

  async function criar(exemplo: boolean) {
    const f = await add(exemplo ? modeloExemplo() : { titulo: "Novo formulário", perguntas: [novaPergunta("", "curta")] });
    if (f) window.location.hash = `#/formularios/${f.id}`;
  }

  if (loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  const atual = id ? rows.find((r) => r.id === id) : null;
  if (id && atual) return <Editor key={atual.id} form={atual} onLocal={patchLocal} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand">Formulários de pré-consulta</h1>
          <p className="text-sm text-slate-500">Crie modelos de perguntas e envie o link para o paciente responder antes da consulta (pela ficha do paciente, aba Questionários).</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => void criar(true)}>Usar modelo de exemplo</button>
          <button className="btn" onClick={() => void criar(false)}>+ Novo formulário</button>
        </div>
      </div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      {rows.length === 0 ? <Empty>Nenhum formulário ainda. Comece pelo modelo de exemplo e adapte, ou crie um do zero.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((f) => (
            <div key={f.id} className="card flex flex-col">
              <a href={`#/formularios/${f.id}`} className="font-semibold text-slate-900 hover:text-brand">{f.titulo || "Sem título"}</a>
              <span className="text-sm text-slate-500">{f.perguntas.length} pergunta{f.perguntas.length === 1 ? "" : "s"}</span>
              <div className="mt-3 flex gap-2">
                <a className="btn-ghost" href={`#/formularios/${f.id}`}>Editar</a>
                <button className="btn-ghost" onClick={async () => { const c = await add({ titulo: `${f.titulo} (cópia)`, descricao: f.descricao, perguntas: f.perguntas }); if (c) window.location.hash = `#/formularios/${c.id}`; }}>Duplicar</button>
                <button className="btn-danger ml-auto" onClick={async () => {
                  if (await confirmar({ titulo: `Apagar “${f.titulo}”?`, texto: "O modelo sai da lista. Os questionários já enviados e as respostas recebidas continuam na ficha de cada paciente." })) void remove(f.id);
                }}>Apagar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
