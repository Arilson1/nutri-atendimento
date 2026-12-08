import { Icone, SISTEMA } from "../Brand";
import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) setMsg({ erro: true, texto: error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message === "Email not confirmed" ? "Confirme o e-mail pelo link que enviamos antes de entrar." : error.message });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password: senha });
      if (error) setMsg({ erro: true, texto: error.message });
      else if (!data.session) setMsg({ erro: false, texto: "Conta criada. Confirme pelo link que enviamos para o seu e-mail. O acesso é liberado depois que a administração aprovar o cadastro." });
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,rgb(var(--brand-light)),transparent_60%)] p-4">
      <div className="mb-6 flex flex-col items-center gap-3"><Icone className="h-14 w-14 drop-shadow-sm" /><span className="text-lg font-semibold tracking-tight text-slate-900">{SISTEMA}</span></div>
      <form onSubmit={submit} className="card w-full max-w-sm p-0 shadow-lg shadow-brand/5">
        <div className="p-6">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{modo === "entrar" ? "Entrar" : "Criar conta"}</h1>
        <p className="mb-4 text-sm text-slate-500">{modo === "entrar" ? "Entre para ver os seus pacientes." : "Crie a sua conta de nutricionista. O acesso é liberado depois de aprovado."}</p>
        <label className="mb-3 block"><span className="lbl">E-mail</span>
          <input className="inp" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <div className="mb-4"><label htmlFor="senha" className="lbl">Senha</label>
          <span className="relative block">
          <input id="senha" className="inp pr-10" type={ver ? "text" : "password"} required minLength={modo === "criar" ? 8 : undefined} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)} />
          <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? "Ocultar senha" : "Mostrar senha"} aria-pressed={ver}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-brand">
            {ver ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
          </span>
        </div>
        {msg && <p className={`mb-3 text-sm ${msg.erro ? "text-red-700" : "text-emerald-700"}`} role="alert">{msg.texto}</p>}
        <button className="btn w-full py-2.5" disabled={busy}>{modo === "entrar" ? "Entrar" : "Criar conta"}</button>
        <button type="button" className="mt-4 w-full text-center text-sm font-medium text-brand hover:underline" onClick={() => { setModo(modo === "entrar" ? "criar" : "entrar"); setMsg(null); }}>
          {modo === "entrar" ? "Ainda não tenho conta" : "Já tenho conta"}
        </button>
        </div>
      </form>
    </div>
  );
}
