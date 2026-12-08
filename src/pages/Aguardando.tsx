import { Icone, SISTEMA } from "../Brand";
import { supabase } from "../lib/supabase";

export default function Aguardando({ email }: { email: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md overflow-hidden p-0 text-center">
        <div className="flex flex-col items-center gap-2 bg-brand px-6 py-6"><Icone className="h-14 w-14" /><span className="text-lg font-semibold text-accent">{SISTEMA}</span></div>
        <div className="p-6">
          <h1 className="text-lg font-bold text-brand">Cadastro em análise</h1>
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
