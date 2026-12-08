import { Icone, SISTEMA } from "../Brand";
import { supabase } from "../lib/supabase";

export default function Aguardando({ email }: { email: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,rgb(var(--brand-light)),transparent_60%)] p-4">
      <div className="mb-6 flex flex-col items-center gap-3"><Icone className="h-14 w-14 drop-shadow-sm" /><span className="text-lg font-semibold tracking-tight text-slate-900">{SISTEMA}</span></div>
      <div className="card w-full max-w-md p-0 text-center shadow-lg shadow-brand/5">
        <div className="p-6">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Cadastro em análise</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sua conta <strong>{email}</strong> foi criada e está aguardando aprovação. Assim que for liberada, é só entrar de novo.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button className="btn" onClick={() => window.location.reload()}>Verificar de novo</button>
            <button className="btn-ghost" onClick={() => void supabase.auth.signOut()}>Sair</button>
          </div>
        </div>
      </div>
    </div>
  );
}
