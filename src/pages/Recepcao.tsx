import { useEffect, useState, type FormEvent } from "react";
import { linkQuestionario, linkWhatsApp } from "../lib/forms";
import { usePacientesBasicos } from "../lib/pacientes";
import { supabase } from "../lib/supabase";
import type { PacienteBasico, Sexo } from "../lib/types";
import { Empty, Field } from "../ui";

/** Lista de pacientes da recepção: só dados de cadastro. */
export function RecepcaoPacientes() {
  const { rows, loading, erro } = usePacientesBasicos(true);
  const [busca, setBusca] = useState("");
  const lista = rows.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()) || (p.telefone ?? "").includes(busca));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand">Pacientes</h1>
        <a className="btn" href="#/r/novo">+ Novo paciente</a>
      </div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <input className="inp max-w-xs" placeholder="Buscar por nome ou telefone" aria-label="Buscar paciente" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {loading ? <p className="text-sm text-slate-500">Carregando…</p>
        : rows.length === 0 ? <Empty>Nenhum paciente ainda. Clique em “Novo paciente”.</Empty>
        : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((p) => (
              <a key={p.id} href={`#/r/${p.id}`} className="card transition hover:border-brand hover:shadow">
                <div className="font-semibold text-slate-900">{p.nome}</div>
                <div className="text-sm text-slate-500">{p.telefone || "Sem telefone"}</div>
              </a>
            ))}
          </div>
        )}
    </div>
  );
}

interface Envio { id: string; titulo: string; token: string; created_at: string; respondido_em: string | null }
interface Modelo { id: string; titulo: string; perguntas: number }
const dataHora = (s: string) => new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Questionarios({ p }: { p: PacienteBasico }) {
  const [envios, setEnvios] = useState<Envio[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [escolhido, setEscolhido] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);

  async function carregar() {
    const [e, m] = await Promise.all([supabase.rpc("recepcao_envios", { p_patient: p.id }), supabase.rpc("recepcao_formularios")]);
    if (e.error || m.error) setErro("Não foi possível carregar os questionários.");
    setEnvios((e.data ?? []) as Envio[]); setModelos((m.data ?? []) as Modelo[]);
  }
  useEffect(() => { void carregar(); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function gerar() {
    const { error } = await supabase.rpc("recepcao_enviar", { p_patient: p.id, p_form: escolhido });
    if (error) setErro("Não foi possível gerar o link."); else { setEscolhido(""); void carregar(); }
  }

  return (
    <section className="card space-y-3">
      <h2 className="h2">Questionário de pré-consulta</h2>
      {modelos.length === 0 ? <p className="text-sm text-slate-600">A nutricionista ainda não criou formulários.</p> : (
        <div className="flex flex-wrap gap-2">
          <select className="inp w-auto min-w-[16rem] flex-1" aria-label="Formulário" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
            <option value="">Escolha o formulário</option>
            {modelos.map((m) => <option key={m.id} value={m.id}>{m.titulo} ({m.perguntas} perguntas)</option>)}
          </select>
          <button className="btn" disabled={!escolhido} onClick={() => void gerar()}>Gerar link</button>
        </div>
      )}
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      {envios.map((r) => {
        const link = linkQuestionario(r.token);
        return (
          <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-3">
            <div className="min-w-0 flex-1">
              <div className="font-medium">{r.titulo}</div>
              <div className="text-xs text-slate-500">Enviado em {dataHora(r.created_at)}{r.respondido_em && ` · respondido em ${dataHora(r.respondido_em)}`}</div>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.respondido_em ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{r.respondido_em ? "Respondido" : "Aguardando resposta"}</span>
            {!r.respondido_em && (
              <div className="flex w-full gap-2">
                <a className="btn" target="_blank" rel="noreferrer" href={linkWhatsApp(p.telefone, `Olá, ${p.nome.split(" ")[0]}! Antes da sua consulta, peço que responda este questionário: ${link}`)}>Enviar pelo WhatsApp</a>
                <button className="btn-ghost" onClick={() => void navigator.clipboard.writeText(link).then(() => { setCopiado(r.id); setTimeout(() => setCopiado(null), 2000); })}>{copiado === r.id ? "Link copiado ✓" : "Copiar link"}</button>
              </div>
            )}
          </div>
        );
      })}
      <p className="text-xs text-slate-500">As respostas ficam visíveis só para a nutricionista.</p>
    </section>
  );
}

/** Cadastro do paciente pela recepção (novo ou existente). */
export function RecepcaoPaciente({ id }: { id: string }) {
  const novo = id === "novo";
  const { rows, loading } = usePacientesBasicos(true);
  const atual = rows.find((p) => p.id === id);
  if (!novo && loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  if (!novo && !atual) return <p className="text-sm text-slate-600">Paciente não encontrado. <a className="text-brand underline" href="#/pacientes">Voltar</a></p>;
  return <Cadastro key={id} p={atual ?? null} />;
}

function Cadastro({ p }: { p: PacienteBasico | null }) {
  const [f, setF] = useState({ nome: p?.nome ?? "", nascimento: p?.nascimento ?? "", sexo: p?.sexo ?? "", telefone: p?.telefone ?? "", email: p?.email ?? "" });
  const [msg, setMsg] = useState<{ erro: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (x: Partial<typeof f>) => { setF((c) => ({ ...c, ...x })); setMsg(null); };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("recepcao_salvar_paciente", {
      p_id: p?.id ?? null, p_nome: f.nome, p_nascimento: f.nascimento || null, p_sexo: (f.sexo || null) as Sexo | null, p_telefone: f.telefone || null, p_email: f.email || null,
    });
    setBusy(false);
    if (error) { setMsg({ erro: true, t: error.message.includes("nome") ? "Informe o nome do paciente." : "Não foi possível salvar. Tente de novo." }); return; }
    if (!p) window.location.hash = `#/r/${data}`;
    else setMsg({ erro: false, t: "Cadastro salvo." });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <a href="#/pacientes" className="text-sm text-brand hover:underline">← Pacientes</a>
        <h1 className="text-2xl font-bold text-brand">{p ? p.nome : "Novo paciente"}</h1>
      </div>
      <form onSubmit={salvar} className="card space-y-3">
        <h2 className="h2">Dados de cadastro</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Nome completo"><input className="inp" required autoFocus={!p} value={f.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
          <Field label="Telefone / WhatsApp"><input className="inp" type="tel" value={f.telefone} onChange={(e) => set({ telefone: e.target.value })} /></Field>
          <Field label="E-mail"><input className="inp" type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} /></Field>
          <Field label="Data de nascimento"><input className="inp" type="date" value={f.nascimento} onChange={(e) => set({ nascimento: e.target.value })} /></Field>
          <Field label="Sexo">
            <select className="inp" value={f.sexo} onChange={(e) => set({ sexo: e.target.value })}>
              <option value="">Selecione</option><option>Feminino</option><option>Masculino</option>
            </select>
          </Field>
        </div>
        {msg && <p className={`text-sm ${msg.erro ? "text-red-700" : "text-emerald-700"}`} role="status">{msg.t}</p>}
        <div className="flex gap-2">
          <button className="btn" disabled={busy}>{busy ? "Salvando…" : p ? "Salvar alterações" : "Cadastrar paciente"}</button>
          {p && <a className="btn-ghost" href="#/">Ir para a agenda</a>}
        </div>
      </form>
      {p && <Questionarios p={{ ...p, ...f, sexo: (f.sexo || null) as Sexo | null, nascimento: f.nascimento || null, telefone: f.telefone || null, email: f.email || null }} />}
    </div>
  );
}
