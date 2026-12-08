import { useEffect, useState } from "react";
import { confirmar } from "../dialog";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import type { Profile } from "../lib/types";
import { Empty } from "../ui";

const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

export default function Admin() {
  const { profile: eu } = useProfile();
  const [rows, setRows] = useState<Profile[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (error) setErro(error.message); else setRows(data as Profile[]);
  }
  useEffect(() => { void carregar(); }, []);

  async function mudar(p: Profile, aprovado: boolean) {
    if (!aprovado && !(await confirmar({ titulo: `Bloquear ${p.nome || p.email}?`, texto: "Ela deixa de acessar o sistema na hora. Os pacientes e registros dela continuam guardados e voltam se você aprovar de novo.", confirmar: "Bloquear" }))) return;
    const { error } = await supabase.rpc("admin_aprovar", { p_user: p.user_id, p_aprovado: aprovado });
    if (error) setErro(error.message); else void carregar();
  }

  if (!rows) return <p className="text-sm text-slate-500">Carregando…</p>;
  const pendentes = rows.filter((r) => !r.aprovado && r.papel === "nutri");
  const nomeDe = (id: string | null) => rows.find((r) => r.user_id === id)?.nome || "nutricionista";
  const linha = (p: Profile) => (
    <div key={p.user_id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-slate-900">{p.nome || <span className="text-slate-400">Sem nome</span>} {p.is_admin && <span className="ml-1 rounded bg-brand-light px-1.5 text-xs text-brand">admin</span>}
          {p.papel === "recepcao" && <span className="ml-1 rounded bg-slate-100 px-1.5 text-xs text-slate-600">recepção de {nomeDe(p.nutri_id)}</span>}</div>
        <div className="text-sm text-slate-500">{p.email} · {[p.crn, `desde ${data(p.created_at)}`].filter(Boolean).join(" · ")}</div>
      </div>
      {p.papel === "recepcao" ? null : p.aprovado
        ? p.user_id !== eu.user_id && <button className="btn-danger" onClick={() => void mudar(p, false)}>Bloquear</button>
        : <button className="btn" onClick={() => void mudar(p, true)}>Aprovar</button>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Administração</h1>
        <p className="text-sm text-slate-500">Quem cria conta pelo site só acessa depois de aprovado aqui. Você vê apenas os dados de cadastro: os pacientes de cada nutricionista continuam privados.</p>
      </div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      <section className="card">
        <h2 className="h2">Aguardando aprovação ({pendentes.length})</h2>
        {pendentes.length === 0 ? <Empty>Nenhum cadastro pendente.</Empty> : pendentes.map(linha)}
      </section>
      <section className="card">
        <h2 className="h2">Com acesso ({rows.filter((r) => r.aprovado).length})</h2>
        {rows.filter((r) => r.aprovado).map(linha)}
        <p className="mt-2 text-xs text-slate-500">A recepção é cadastrada e removida pela própria nutricionista, em Equipe. Bloquear uma nutricionista bloqueia também a recepção dela.</p>
      </section>
    </div>
  );
}
