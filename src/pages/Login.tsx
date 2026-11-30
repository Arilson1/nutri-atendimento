import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);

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
      else if (!data.session) setMsg({ erro: false, texto: "Conta criada. Abra o link de confirmação que enviamos para o seu e-mail e depois entre." });
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm overflow-hidden p-0">
        <div className="bg-brand px-6 py-5"><img src="/logo.png" alt="Suzane Carvalho, nutricionista" className="mx-auto h-36" /></div>
        <div className="p-5">
        <h1 className="text-lg font-bold text-brand">Atendimento nutricional</h1>
        <p className="mb-4 text-sm text-slate-500">{modo === "entrar" ? "Entre para ver os seus pacientes." : "Crie a sua conta de nutricionista."}</p>
        <label className="mb-3 block"><span className="lbl">E-mail</span>
          <input className="inp" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mb-4 block"><span className="lbl">Senha</span>
          <input className="inp" type="password" required minLength={modo === "criar" ? 8 : undefined} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        {msg && <p className={`mb-3 text-sm ${msg.erro ? "text-red-700" : "text-emerald-700"}`} role="alert">{msg.texto}</p>}
        <button className="btn w-full" disabled={busy}>{modo === "entrar" ? "Entrar" : "Criar conta"}</button>
        <button type="button" className="mt-3 w-full text-center text-sm text-brand hover:underline" onClick={() => { setModo(modo === "entrar" ? "criar" : "entrar"); setMsg(null); }}>
          {modo === "entrar" ? "Ainda não tenho conta" : "Já tenho conta"}
        </button>
        </div>
      </form>
    </div>
  );
}
