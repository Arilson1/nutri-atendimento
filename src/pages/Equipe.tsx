import { useEffect, useState, type FormEvent } from "react";
import { confirmar } from "../dialog";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import type { Profile } from "../lib/types";
import { Empty, Field } from "../ui";

const ERROS: [string, string][] = [
  ["já tem uma conta", "Este e-mail já tem uma conta no sistema. Use outro e-mail."],
  ["e-mail inválido", "Confira o e-mail digitado."],
  ["8 caracteres", "A senha provisória precisa ter pelo menos 8 caracteres."],
];
const traduz = (m: string) => ERROS.find(([k]) => m.includes(k))?.[1] ?? "Não foi possível concluir. Tente de novo.";

export default function Equipe() {
  const { profile } = useProfile();
  const [rows, setRows] = useState<Profile[] | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [criada, setCriada] = useState<{ email: string; senha: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function carregar() {
    const { data, error } = await supabase.from("profiles").select("*").eq("nutri_id", profile.user_id).order("nome");
    if (error) setErro(error.message); else setRows(data as Profile[]);
  }
  useEffect(() => { void carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro(null); setCriada(null); setBusy(true);
    const { error } = await supabase.rpc("equipe_criar_recepcao", { p_nome: nome, p_email: email, p_senha: senha });
    setBusy(false);
    if (error) { setErro(traduz(error.message)); return; }
    setCriada({ email: email.trim().toLowerCase(), senha });
    setNome(""); setEmail(""); setSenha("");
    void carregar();
  }

  async function remover(p: Profile) {
    if (!(await confirmar({ titulo: `Remover ${p.nome || p.email} da equipe?`, texto: "A conta dela é apagada e ela perde o acesso na hora. Pacientes e agendamentos que ela cadastrou continuam com você.", confirmar: "Remover" }))) return;
    const { error } = await supabase.rpc("equipe_remover", { p_user: p.user_id });
    if (error) setErro(traduz(error.message)); else void carregar();
  }

  const gerar = () => setSenha(Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("") + "2026");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Equipe</h1>
        <p className="text-sm text-slate-500">A recepção cadastra pacientes, cuida da agenda e envia os links dos questionários. Ela não vê anamnese, avaliações, exames, planos nem as respostas.</p>
      </div>

      <form onSubmit={criar} className="card space-y-3">
        <h2 className="h2">Cadastrar recepcionista</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nome"><input className="inp" required value={nome} onChange={(e) => setNome(e.target.value)} /></Field>
          <Field label="E-mail (será o login dela)"><input className="inp" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Senha provisória">
            <div className="flex gap-1">
              <input className="inp" type={ver ? "text" : "password"} required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
              <button type="button" className="btn-ghost px-2" onClick={() => setVer(!ver)} aria-label={ver ? "Ocultar senha" : "Mostrar senha"}>{ver ? "Ocultar" : "Ver"}</button>
            </div>
            <button type="button" className="mt-1 text-xs text-brand hover:underline" onClick={() => { gerar(); setVer(true); }}>Gerar uma senha</button>
          </Field>
        </div>
        {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
        {criada && (
          <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-900" role="status">
            Conta criada. Passe para ela: endereço <strong>{window.location.origin}</strong>, e-mail <strong>{criada.email}</strong> e senha <strong>{criada.senha}</strong>. Ela pode trocar a senha em “Meu perfil”.
          </div>
        )}
        <button className="btn" disabled={busy}>{busy ? "Criando…" : "Cadastrar"}</button>
      </form>

      <section className="card">
        <h2 className="h2">Recepção</h2>
        {!rows ? <p className="text-sm text-slate-500">Carregando…</p>
          : rows.length === 0 ? <Empty>Ninguém na equipe ainda.</Empty>
          : rows.map((p) => (
            <div key={p.user_id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-3 last:border-0">
              <div className="flex-1">
                <div className="font-semibold text-slate-900">{p.nome || "Sem nome"}</div>
                <div className="text-sm text-slate-500">{p.email} · desde {new Date(p.created_at).toLocaleDateString("pt-BR")}</div>
              </div>
              <button className="btn-danger" onClick={() => void remover(p)}>Remover</button>
            </div>
          ))}
      </section>
    </div>
  );
}
