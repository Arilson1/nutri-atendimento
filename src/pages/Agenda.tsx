import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { confirmar } from "../dialog";
import { linkWhatsApp } from "../lib/forms";
import { usePacientesBasicos } from "../lib/pacientes";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import type { Appointment, StatusAgenda } from "../lib/types";
import { Empty, Field } from "../ui";

const STATUS: { v: StatusAgenda; t: string; cls: string }[] = [
  { v: "agendado", t: "Agendado", cls: "bg-slate-100 text-slate-700" },
  { v: "confirmado", t: "Confirmado", cls: "bg-emerald-100 text-emerald-800" },
  { v: "realizado", t: "Realizado", cls: "bg-brand-light text-brand" },
  { v: "faltou", t: "Faltou", cls: "bg-amber-100 text-amber-800" },
  { v: "cancelado", t: "Cancelado", cls: "bg-red-100 text-red-700 line-through" },
];
const TIPOS = ["Primeira consulta", "Retorno", "Consulta online", "Bioimpedância"];
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const mesmoDia = (a: Date, b: Date) => iso(a) === iso(b);
const inicioSemana = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - x.getDay()); return x; };
const somaDias = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fim = (a: Appointment) => new Date(new Date(a.inicio).getTime() + a.duracao_min * 60000);

interface Rascunho { id: string | null; patient_id: string | null; paciente_nome: string; telefone: string; data: string; hora: string; duracao_min: number; tipo: string; obs: string }

function FormAgendamento({ inicial, todos, onSalvo, onCancelar }: { inicial: Rascunho; todos: Appointment[]; onSalvo: () => void; onCancelar: () => void }) {
  const { profile } = useProfile();
  const pacientes = usePacientesBasicos(profile.papel === "recepcao");
  const [r, setR] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Rascunho>) => setR((x) => ({ ...x, ...p }));

  function escolherNome(nome: string) {
    const p = pacientes.rows.find((x) => x.nome.toLowerCase() === nome.trim().toLowerCase());
    set(p ? { paciente_nome: p.nome, patient_id: p.id, telefone: p.telefone ?? r.telefone } : { paciente_nome: nome, patient_id: null });
  }

  const inicio = r.data && r.hora ? new Date(`${r.data}T${r.hora}`) : null;
  const conflito = inicio && todos.find((a) => a.id !== r.id && a.status !== "cancelado" && new Date(a.inicio) < new Date(inicio.getTime() + r.duracao_min * 60000) && fim(a) > inicio);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!inicio || !r.paciente_nome.trim()) { setErro("Preencha paciente, data e horário."); return; }
    setBusy(true); setErro(null);
    const dados = { patient_id: r.patient_id, paciente_nome: r.paciente_nome.trim(), telefone: r.telefone.trim() || null, inicio: inicio.toISOString(), duracao_min: r.duracao_min, tipo: r.tipo.trim() || "Consulta", obs: r.obs.trim() || null };
    const { error } = r.id ? await supabase.from("appointments").update(dados).eq("id", r.id) : await supabase.from("appointments").insert(dados);
    setBusy(false);
    if (error) setErro("Não foi possível salvar o agendamento. Tente de novo.");
    else onSalvo();
  }

  return (
    <form onSubmit={salvar} className="card space-y-3 ring-1 ring-brand/20">
      <h2 className="h2">{r.id ? "Editar agendamento" : "Novo agendamento"}</h2>
      <datalist id="agenda-pacientes">{pacientes.rows.map((p) => <option key={p.id} value={p.nome} />)}</datalist>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Paciente (escolha da lista ou digite um nome novo)">
          <input className="inp" list="agenda-pacientes" autoFocus={!r.id} value={r.paciente_nome} onChange={(e) => escolherNome(e.target.value)} />
          {r.paciente_nome.trim() && !r.patient_id && <span className="mt-1 block text-xs text-amber-700">Não está cadastrado: fica só com o nome na agenda.</span>}
        </Field>
        <Field label="Telefone / WhatsApp"><input className="inp" type="tel" value={r.telefone} onChange={(e) => set({ telefone: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Data"><input className="inp" type="date" required value={r.data} onChange={(e) => set({ data: e.target.value })} /></Field>
        <Field label="Horário"><input className="inp" type="time" required step={300} value={r.hora} onChange={(e) => set({ hora: e.target.value })} /></Field>
        <Field label="Duração">
          <select className="inp" value={r.duracao_min} onChange={(e) => set({ duracao_min: Number(e.target.value) })}>
            {[15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`}</option>)}
          </select>
        </Field>
        <Field label="Tipo">
          <input className="inp" list="agenda-tipos" value={r.tipo} onChange={(e) => set({ tipo: e.target.value })} />
          <datalist id="agenda-tipos">{TIPOS.map((t) => <option key={t} value={t} />)}</datalist>
        </Field>
      </div>
      <Field label="Observação"><input className="inp" value={r.obs} onChange={(e) => set({ obs: e.target.value })} /></Field>
      {conflito && <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-800">Atenção: conflita com {conflito.paciente_nome} às {hora(new Date(conflito.inicio))}.</p>}
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <div className="flex gap-2">
        <button className="btn" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</button>
        <button type="button" className="btn-ghost" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

export default function Agenda() {
  const { profile } = useProfile();
  const recepcao = profile.papel === "recepcao";
  const [dia, setDia] = useState(() => new Date());
  const [itens, setItens] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState<Rascunho | null>(null);
  const semana = useMemo(() => inicioSemana(dia), [dia]);

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from("appointments").select("*")
      .gte("inicio", semana.toISOString()).lt("inicio", somaDias(semana, 7).toISOString()).order("inicio");
    if (error) setErro(error.message); else setItens((data ?? []) as Appointment[]);
    setLoading(false);
  }, [semana]);
  useEffect(() => { void carregar(); }, [carregar]);

  const doDia = itens.filter((a) => mesmoDia(new Date(a.inicio), dia));
  const hoje = new Date();

  async function mudarStatus(a: Appointment, status: StatusAgenda) {
    setItens((xs) => xs.map((x) => (x.id === a.id ? { ...x, status } : x)));
    const { error } = await supabase.from("appointments").update({ status }).eq("id", a.id);
    if (error) { setErro("Não foi possível mudar o status."); void carregar(); }
  }

  async function apagar(a: Appointment) {
    if (!(await confirmar({ titulo: `Apagar o agendamento de ${a.paciente_nome}?`, texto: `${new Date(a.inicio).toLocaleDateString("pt-BR")} às ${hora(new Date(a.inicio))}. Para manter o histórico, prefira marcar como cancelado.` }))) return;
    const { error } = await supabase.from("appointments").delete().eq("id", a.id);
    if (error) setErro("Não foi possível apagar."); else void carregar();
  }

  const novo = (): Rascunho => ({ id: null, patient_id: null, paciente_nome: "", telefone: "", data: iso(dia), hora: "09:00", duracao_min: 60, tipo: "Consulta", obs: "" });
  const editar = (a: Appointment): Rascunho => {
    const d = new Date(a.inicio);
    return { id: a.id, patient_id: a.patient_id, paciente_nome: a.paciente_nome, telefone: a.telefone ?? "", data: iso(d), hora: hora(d), duracao_min: a.duracao_min, tipo: a.tipo, obs: a.obs ?? "" };
  };
  const linkPaciente = (id: string) => (recepcao ? `#/r/${id}` : `#/p/${id}/anamnese`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="titulo">Agenda</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-ghost" aria-label="Semana anterior" onClick={() => setDia(somaDias(dia, -7))}>‹</button>
          <button className="btn-ghost" onClick={() => setDia(new Date())}>Hoje</button>
          <button className="btn-ghost" aria-label="Próxima semana" onClick={() => setDia(somaDias(dia, 7))}>›</button>
          <input className="inp w-auto" type="date" aria-label="Ir para a data" value={iso(dia)} onChange={(e) => e.target.value && setDia(new Date(`${e.target.value}T12:00`))} />
          <button className="btn" onClick={() => setEditando(novo())}>+ Agendar</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => somaDias(semana, i)).map((d) => {
          const n = itens.filter((a) => a.status !== "cancelado" && mesmoDia(new Date(a.inicio), d)).length;
          const sel = mesmoDia(d, dia);
          return (
            <button key={iso(d)} onClick={() => setDia(d)} aria-pressed={sel}
              className={`rounded-xl border px-1 py-2.5 text-center transition ${sel ? "border-brand bg-brand text-white shadow-sm" : mesmoDia(d, hoje) ? "border-brand/40 bg-white text-brand" : "border-slate-200 bg-white hover:border-slate-300"}`}>
              <div className={`text-xs ${sel ? "text-white/80" : "text-slate-500"}`}>{DIAS[d.getDay()]}</div>
              <div className="text-lg font-semibold leading-tight">{d.getDate()}</div>
              <div className={`text-xs ${sel ? "text-white/90" : n ? "text-brand" : "text-slate-400"}`}>{n ? <>{n}<span className="hidden sm:inline"> consulta{n > 1 ? "s" : ""}</span></> : <span className="hidden sm:inline">livre</span>}&nbsp;</div>
            </button>
          );
        })}
      </div>

      {editando && <FormAgendamento key={editando.id ?? "novo"} inicial={editando} todos={itens} onCancelar={() => setEditando(null)} onSalvo={() => { setEditando(null); void carregar(); }} />}
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-600">{((t) => t.charAt(0).toUpperCase() + t.slice(1))(dia.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</h2>
        {loading ? <p className="text-sm text-slate-500">Carregando…</p>
          : doDia.length === 0 ? <Empty>Nenhuma consulta neste dia.</Empty>
          : (
            <div className="space-y-2">
              {doDia.map((a) => {
                const ini = new Date(a.inicio);
                const st = STATUS.find((s) => s.v === a.status) ?? STATUS[0];
                const msg = `Olá, ${a.paciente_nome.split(" ")[0]}! Passando para confirmar sua consulta${profile.papel === "nutri" && profile.nome ? ` com ${profile.nome}` : ""} em ${ini.toLocaleDateString("pt-BR")} às ${hora(ini)}. Podemos confirmar?`;
                return (
                  <div key={a.id} className={`card flex flex-wrap items-center gap-3 border-l-4 border-l-brand py-3.5 ${a.status === "cancelado" ? "opacity-60" : ""}`}>
                    <div className="w-24 shrink-0">
                      <div className="text-lg font-semibold tabular-nums text-slate-900">{hora(ini)}</div>
                      <div className="text-xs text-slate-500">até {hora(fim(a))}</div>
                    </div>
                    <div className="min-w-[10rem] flex-1">
                      {a.patient_id ? <a className="font-semibold text-slate-900 hover:text-brand hover:underline" href={linkPaciente(a.patient_id)}>{a.paciente_nome}</a>
                        : <span className="font-semibold text-slate-900">{a.paciente_nome}</span>}
                      <div className="text-sm text-slate-500">{[a.tipo, a.telefone, a.obs].filter(Boolean).join(" · ")}</div>
                    </div>
                    <select aria-label={`Status de ${a.paciente_nome}`} className={`rounded-full border-0 px-3 py-1 text-xs font-semibold ${st.cls}`} value={a.status} onChange={(e) => void mudarStatus(a, e.target.value as StatusAgenda)}>
                      {STATUS.map((s) => <option key={s.v} value={s.v}>{s.t}</option>)}
                    </select>
                    <div className="flex gap-1">
                      {a.telefone && a.status === "agendado" && <a className="btn-ghost" href={linkWhatsApp(a.telefone, msg)} target="_blank" rel="noreferrer">Confirmar no WhatsApp</a>}
                      <button className="btn-ghost" onClick={() => setEditando(editar(a))}>Editar</button>
                      <button className="btn-danger" aria-label={`Apagar agendamento de ${a.paciente_nome}`} onClick={() => void apagar(a)}>✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </section>
    </div>
  );
}
